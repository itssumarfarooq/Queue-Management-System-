import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
// @ts-ignore
import { PrismaClient } from '@prisma/client';
import { addMinutes, differenceInMinutes, format } from 'date-fns';

// Define types locally since they might not be generated yet
type TokenStatus = 'PENDING' | 'CALLED' | 'COMPLETED' | 'NO_SHOW' | 'PAUSED' | 'REQUEUED';

// --- CONFIG ---
const PORT = process.env.PORT || 3001;
const prisma = new PrismaClient();
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());

// --- MOCK SMS PROVIDER ---
async function sendSMS(phone: string, message: string) {
  console.log(`\n📱 [MOCK SMS] To: ${phone} | Msg: "${message}"\n`);
  return true; // Success
}

// --- QUEUE LOGIC HELPER ---
async function calculateETA(branchId: string, serviceId: string) {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) return new Date();

  const activeCounters = await prisma.counter.count({
    where: { 
      branchId, 
      isActive: true,
      services: { some: { id: serviceId } }
    }
  });

  const count = activeCounters || 1; // Prevent div by zero
  
  const tokensAhead = await prisma.token.count({
    where: {
      branchId,
      serviceId,
      status: { in: ['PENDING', 'REQUEUED'] }
    }
  });

  const minutesToAdd = (tokensAhead * service.avgHandleMinutes) / count + 5; // +5 buffer
  return addMinutes(new Date(), Math.ceil(minutesToAdd));
}

// --- BACKGROUND WORKER (SIMULATED) ---
// Checks for reminders every minute
setInterval(async () => {
  const now = new Date();
  const dueReminders = await prisma.reminder.findMany({
    where: {
      status: 'PENDING',
      sendAt: { lte: now }
    },
    include: { token: true }
  });

  for (const reminder of dueReminders) {
    let msg = "";
    if (reminder.type === 'T30') msg = `NADRA: Your turn is approx 30 mins away. Token: ${reminder.token.tokenNumber}`;
    if (reminder.type === 'T15') msg = `NADRA: Please be ready. ~15 mins left. Token: ${reminder.token.tokenNumber}`;
    
    await sendSMS(reminder.token.phone, msg);
    
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: 'SENT' }
    });
  }
}, 60000);

// --- ROUTES ---

// 1. Metadata
app.get('/api/meta', async (req, res) => {
  const branches = await prisma.branch.findMany({ include: { services: true } });
  res.json({ branches });
});

// 2. Issue Token (Citizen)
app.post('/api/token', async (req, res) => {
  const { branchId, serviceId, phone, last4cnic } = req.body;
  
  try {
    const eta = await calculateETA(branchId, serviceId);
    
    // Generate simple token number (e.g., first letter of service + increment)
    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    const countToday = await prisma.token.count({ 
        where: { branchId, createdAt: { gte: new Date(new Date().setHours(0,0,0,0)) } } 
    });
    const prefix = service?.name.charAt(0).toUpperCase() || "T";
    const tokenNumber = `${prefix}-${100 + countToday + 1}`;

    const token = await prisma.token.create({
      data: {
        branchId, serviceId, phone, last4cnic,
        tokenNumber,
        etaTime: eta,
        status: 'PENDING'
      }
    });

    // Schedule Reminders
    if (differenceInMinutes(eta, new Date()) > 30) {
      await prisma.reminder.create({
        data: { tokenId: token.id, type: 'T30', sendAt: addMinutes(eta, -30) }
      });
    }
    if (differenceInMinutes(eta, new Date()) > 15) {
      await prisma.reminder.create({
        data: { tokenId: token.id, type: 'T15', sendAt: addMinutes(eta, -15) }
      });
    }

    // Emit Event
    io.to(`branch:${branchId}`).emit('queue:update', { serviceId });

    res.json(token);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to issue token" });
  }
});

// 3. Get Token Status
app.get('/api/token/:id', async (req, res) => {
  const token = await prisma.token.findUnique({
    where: { id: req.params.id },
    include: { service: true, branch: true, counter: true }
  });
  
  if (!token) return res.status(404).json({ error: "Not found" });

  // Calc real-time stats
  const serving = await prisma.token.findFirst({
    where: { branchId: token.branchId, serviceId: token.serviceId, status: 'CALLED' },
    orderBy: { calledAt: 'desc' }
  });
  
  const ahead = await prisma.token.count({
    where: {
      branchId: token.branchId,
      serviceId: token.serviceId,
      status: { in: ['PENDING', 'REQUEUED'] },
      sequenceNumber: { lt: token.sequenceNumber }
    }
  });

  res.json({ token, serving, ahead });
});

// 4. Staff Login (Mock)
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await prisma.staffUser.findUnique({ where: { username } });
  if (user && user.passwordHash === password) {
    res.json({ user });
  } else {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

// 5. Staff: Get Queue
app.get('/api/staff/queue', async (req, res) => {
  const { branchId, serviceId, status } = req.query;
  const tokens = await prisma.token.findMany({
    where: {
      branchId: String(branchId),
      serviceId: String(serviceId),
      status: status ? (status as TokenStatus) : undefined
    },
    include: { service: true, branch: true },
    orderBy: { sequenceNumber: 'asc' },
    take: 50
  });
  res.json(tokens);
});

// 6. Staff: Call Next
app.post('/api/staff/call-next', async (req, res) => {
  const { branchId, serviceId, counterId, staffId } = req.body;

  try {
    const nextToken = await prisma.$transaction(async (tx: any) => {
      // Find oldest pending
      const t = await tx.token.findFirst({
        where: { branchId, serviceId, status: { in: ['PENDING', 'REQUEUED'] } },
        orderBy: { sequenceNumber: 'asc' }
      });

      if (!t) throw new Error("No tokens in queue");

      // Update
      const updated = await tx.token.update({
        where: { id: t.id },
        data: {
          status: 'CALLED',
          calledAt: new Date(),
          counterId
        }
      });
      
      // Audit
      await tx.auditLog.create({
        data: {
          branchId,
          action: 'CALL_NEXT',
          actorStaffId: staffId,
          tokenId: t.id,
          metaJson: JSON.stringify({ counterId })
        }
      });

      return updated;
    });

    // SMS
    await sendSMS(nextToken.phone, `NADRA: Valid Token ${nextToken.tokenNumber}. Please proceed to ${counterId}.`);

    // Realtime Broadcast
    io.to(`branch:${branchId}`).emit('token:called', nextToken);
    
    res.json(nextToken);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// 7. Staff: Update Status (Complete/NoShow/Requeue)
app.post('/api/token/:id/status', async (req, res) => {
  const { status, staffId } = req.body; // COMPLETED, NO_SHOW, REQUEUED
  const { id } = req.params;

  const updateData: any = { status };
  if (status === 'COMPLETED') updateData.completedAt = new Date();
  if (status === 'REQUEUED') {
    // Logic: move to end of queue? Or just change status? 
    // For MVP, just changing status to REQUEUED (which we treat as PENDING but low prio if we had complex sort)
    // Here we just reset status so they can be picked up again.
  }

  const token = await prisma.token.update({
    where: { id },
    data: updateData
  });

  io.to(`branch:${token.branchId}`).emit('queue:update', { branchId: token.branchId });
  res.json(token);
});

// 8. Admin Reports
app.get('/api/admin/stats', async (req, res) => {
    const { branchId } = req.query;
    const total = await prisma.token.count({ where: { branchId: String(branchId) } });
    const served = await prisma.token.count({ where: { branchId: String(branchId), status: 'COMPLETED' } });
    const pending = await prisma.token.count({ where: { branchId: String(branchId), status: 'PENDING' } });
    
    res.json({ total, served, pending });
});

// --- SOCKET.IO ---
io.on('connection', (socket) => {
  console.log('Client connected', socket.id);
  
  socket.on('join:branch', (branchId) => {
    socket.join(`branch:${branchId}`);
  });

  socket.on('disconnect', () => {
    // console.log('Client disconnected');
  });
});

httpServer.listen(PORT, () => {
  console.log(`SERVER RUNNING ON PORT ${PORT}`);
});