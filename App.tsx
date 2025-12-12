import React, { createContext, useContext, useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import { Button, Input, Card, Spinner } from './components/ui';
import { Branch, Service, Token, User } from './types';
import { io } from "socket.io-client";

// --- CONTEXT ---
const API_URL = 'http://localhost:3001/api';
const SOCKET_URL = 'http://localhost:3001';

const LangContext = createContext<{ lang: 'en' | 'ur', toggleLang: () => void, t: (k: string) => string }>({} as any);

const dictionary: any = {
    'welcome': { en: 'Welcome to NADRA', ur: 'نادرا میں خوش آمدید' },
    'select_city': { en: 'Select City', ur: 'شہر منتخب کریں' },
    'select_branch': { en: 'Select Branch', ur: 'برانچ منتخب کریں' },
    'select_service': { en: 'Select Service', ur: 'سروس منتخب کریں' },
    'phone_label': { en: 'Mobile Number', ur: 'موبائل نمبر' },
    'get_token': { en: 'Get Token', ur: 'ٹوکن حاصل کریں' },
    'your_token': { en: 'Your Token', ur: 'آپ کا ٹوکن' },
    'eta': { en: 'Estimated Time', ur: 'متوقع وقت' },
    'now_serving': { en: 'Now Serving', ur: 'اب سروس جاری ہے' },
    'people_ahead': { en: 'People Ahead', ur: 'آپ سے پہلے' },
    'call_next': { en: 'Call Next', ur: 'اگلا بلائیں' },
    'staff_login': { en: 'Staff Login', ur: 'عملہ لاگ ان' },
};

// --- HOOKS ---
const useSocket = (branchId?: string) => {
    const [socket, setSocket] = useState<any>(null);
    useEffect(() => {
        const s = io(SOCKET_URL);
        if (branchId) s.emit('join:branch', branchId);
        setSocket(s);
        return () => { s.disconnect(); };
    }, [branchId]);
    return socket;
};

// --- PAGES ---

const Layout = ({ children }: any) => {
    const { lang, toggleLang, t } = useContext(LangContext);
    const isRTL = lang === 'ur';

    return (
        <div dir={isRTL ? 'rtl' : 'ltr'} className="min-h-screen flex flex-col font-sans">
            <header className="bg-primary-700 text-white p-4 shadow-md sticky top-0 z-10">
                <div className="max-w-4xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-primary-700 font-bold">N</div>
                        <h1 className="font-bold text-lg">{t('welcome')}</h1>
                    </div>
                    <button onClick={toggleLang} className="text-sm bg-primary-800 px-3 py-1 rounded hover:bg-primary-600 transition">
                        {lang === 'en' ? 'اردو' : 'English'}
                    </button>
                </div>
            </header>
            <main className="flex-1 max-w-4xl mx-auto w-full p-4">
                {children}
            </main>
        </div>
    );
};

// 1. CITIZEN LANDING
const CitizenLanding = () => {
    const { t } = useContext(LangContext);
    const navigate = useNavigate();
    const [branches, setBranches] = useState<Branch[]>([]);
    const [cities, setCities] = useState<string[]>([]);
    
    const [selectedCity, setSelectedCity] = useState('');
    const [selectedBranch, setSelectedBranch] = useState('');
    const [selectedService, setSelectedService] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetch(`${API_URL}/meta`).then(r => r.json()).then(d => {
            setBranches(d.branches);
            const uniqueCities = Array.from(new Set(d.branches.map((b: Branch) => b.city))).sort() as string[];
            setCities(uniqueCities);
        });
    }, []);

    const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedCity(e.target.value);
        setSelectedBranch('');
        setSelectedService('');
    };

    const handleSubmit = async () => {
        if (!phone || !selectedService) return;
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ branchId: selectedBranch, serviceId: selectedService, phone })
            });
            const data = await res.json();
            navigate(`/queue/${data.id}`);
        } catch (e) {
            alert('Error creating token');
        }
        setLoading(false);
    };

    const activeBranch = branches.find(b => b.id === selectedBranch);
    const filteredBranches = branches.filter(b => b.city === selectedCity);

    return (
        <div className="space-y-6 animate-fade-in">
            <Card className="p-6">
                <h2 className="text-xl font-bold mb-4 text-primary-700 border-b pb-2">{t('get_token')}</h2>
                
                <div className="space-y-4">
                    {/* City Selection */}
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('select_city')}</label>
                        <select 
                            className="w-full border p-2 rounded-lg"
                            value={selectedCity}
                            onChange={handleCityChange}
                        >
                            <option value="">-- Select --</option>
                            {cities.map(city => <option key={city} value={city}>{city}</option>)}
                        </select>
                    </div>

                    {/* Branch Selection (Disabled until city selected) */}
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${!selectedCity ? 'text-gray-400' : ''}`}>{t('select_branch')}</label>
                        <select 
                            className="w-full border p-2 rounded-lg disabled:bg-gray-100"
                            value={selectedBranch}
                            onChange={e => { setSelectedBranch(e.target.value); setSelectedService(''); }}
                            disabled={!selectedCity}
                        >
                            <option value="">-- Select --</option>
                            {filteredBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                    </div>

                    {selectedBranch && (
                        <div className="animate-fade-in">
                            <label className="block text-sm font-medium mb-1">{t('select_service')}</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {activeBranch?.services.map(s => (
                                    <button
                                        key={s.id}
                                        onClick={() => setSelectedService(s.id)}
                                        className={`p-3 rounded-lg border text-left transition ${selectedService === s.id ? 'bg-primary-50 border-primary-500 ring-1 ring-primary-500' : 'hover:bg-gray-50'}`}
                                    >
                                        <div className="font-semibold">{s.name}</div>
                                        <div className="text-xs text-gray-500">~{s.avgHandleMinutes} mins</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {selectedService && (
                        <div className="animate-fade-in">
                             <Input 
                                label={t('phone_label')} 
                                placeholder="0300 1234567" 
                                value={phone} 
                                onChange={(e: any) => setPhone(e.target.value)} 
                            />
                        </div>
                    )}

                    <Button 
                        disabled={!selectedService || phone.length < 10 || loading} 
                        className="w-full py-3 text-lg"
                        onClick={handleSubmit}
                    >
                        {loading ? <Spinner /> : t('get_token')}
                    </Button>
                </div>
            </Card>
        </div>
    );
};

// 2. CITIZEN QUEUE VIEW
const CitizenQueue = () => {
    const { id } = useParams();
    const { t } = useContext(LangContext);
    const [data, setData] = useState<{ token: Token, serving: Token | null, ahead: number } | null>(null);
    const socket = useSocket(data?.token.branch.id);

    const refresh = () => {
        fetch(`${API_URL}/token/${id}`).then(r => r.json()).then(setData);
    };

    useEffect(() => {
        refresh();
    }, [id]);

    useEffect(() => {
        if (!socket) return;
        socket.on('queue:update', refresh);
        socket.on('token:called', (calledToken: Token) => {
             if (calledToken.id === id) refresh(); // Me called
             else refresh(); // Someone else called
        });
        return () => { socket.off('queue:update'); socket.off('token:called'); }
    }, [socket, id]);

    if (!data) return <div className="p-10 flex justify-center"><Spinner /></div>;

    const isCalled = data.token.status === 'CALLED';
    const eta = new Date(data.token.etaTime);

    return (
        <div className="space-y-6 text-center">
            <Card className={`p-8 border-t-8 ${isCalled ? 'border-green-500 bg-green-50' : 'border-primary-600'}`}>
                <div className="text-gray-500 uppercase tracking-wide text-xs font-bold mb-2">{t('your_token')}</div>
                <div className="text-6xl font-black text-slate-800 mb-4">{data.token.tokenNumber}</div>
                
                {isCalled ? (
                     <div className="animate-bounce bg-green-600 text-white py-2 px-4 rounded-full inline-block font-bold mb-4">
                        Please proceed to Counter {data.token.counter?.name || '?'}
                     </div>
                ) : (
                    <div className="flex justify-center gap-8 mb-6">
                        <div>
                            <div className="text-sm text-gray-500">{t('eta')}</div>
                            <div className="font-bold text-xl">{eta.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                        </div>
                        <div>
                            <div className="text-sm text-gray-500">{t('people_ahead')}</div>
                            <div className="font-bold text-xl">{data.ahead}</div>
                        </div>
                    </div>
                )}
                
                {/* QR Placeholder */}
                <div className="bg-white p-2 inline-block rounded-lg border">
                    <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${id}`} 
                        alt="Token QR" 
                        className="w-32 h-32"
                    />
                </div>
                <div className="text-xs text-gray-400 mt-2">Scan at counter</div>
            </Card>

            <Card className="p-4 text-left">
                <div className="text-sm font-bold text-gray-500 mb-2">{t('now_serving')}</div>
                {data.serving ? (
                    <div className="flex justify-between items-center">
                         <span className="text-2xl font-bold text-primary-600">{data.serving.tokenNumber}</span>
                         <span className="bg-gray-200 px-2 py-1 rounded text-sm">{data.serving.counter?.name}</span>
                    </div>
                ) : (
                    <div className="text-gray-400 italic">Waiting for staff...</div>
                )}
            </Card>
        </div>
    );
};

// 3. STAFF DASHBOARD
const StaffDashboard = () => {
    const [user, setUser] = useState<User | null>(null);
    const [queue, setQueue] = useState<Token[]>([]);
    const [counterId, setCounterId] = useState(''); // Would come from user selection usually
    const socket = useSocket(user?.branchId);

    // Login Form State
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const login = async () => {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ username, password })
        });
        if (res.ok) {
            const data = await res.json();
            setUser(data.user);
            // Auto select counter 1 for demo
            setCounterId('counter-uuid-placeholder'); // Ideally fetched
        } else {
            alert('Invalid credentials');
        }
    };

    const fetchQueue = () => {
        if (!user) return;
        // Fetch all pending for this branch. In real app, filter by service linked to counter
        // For MVP, we fetch all for the branch's main service
        const serviceId = 'service-uuid'; // This logic needs to be dynamic based on counter selection
        // Mock fetch logic:
        fetch(`${API_URL}/staff/queue?branchId=${user.branchId}&status=PENDING`).then(r => r.json()).then(setQueue);
    };

    useEffect(() => {
        if (user) fetchQueue();
    }, [user]);

    useEffect(() => {
        if (!socket) return;
        socket.on('queue:update', fetchQueue);
        return () => socket.off('queue:update');
    }, [socket]);

    const callNext = async () => {
        // Find a service ID from the queue or assume the staff is assigned to one
        if (queue.length === 0) return alert("Queue empty");
        const serviceId = queue[0].service.id; 
        
        const res = await fetch(`${API_URL}/staff/call-next`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ 
                branchId: user?.branchId, 
                serviceId, 
                counterId: "Counter 1", // Hardcoded for MVP simplicity 
                staffId: user?.id 
            })
        });
        if (!res.ok) alert("Failed to call");
        else fetchQueue();
    };

    const updateStatus = async (id: string, status: string) => {
        await fetch(`${API_URL}/token/${id}/status`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ status, staffId: user?.id })
        });
        fetchQueue();
    };

    if (!user) {
        return (
            <div className="max-w-md mx-auto mt-20">
                <Card className="p-8">
                    <h2 className="text-2xl font-bold mb-6 text-center text-primary-700">Staff Portal</h2>
                    <Input label="Username" value={username} onChange={(e:any) => setUsername(e.target.value)} />
                    <Input label="Password" type="password" value={password} onChange={(e:any) => setPassword(e.target.value)} />
                    <Button onClick={login} className="w-full mt-4">Login</Button>
                    <div className="mt-4 text-xs text-center text-gray-400">Demo: admin/admin123 or staff/staff123</div>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Counter 1 - {user.name}</h2>
                <Button variant="ghost" onClick={() => setUser(null)}>Logout</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6 md:col-span-1 flex flex-col justify-center items-center bg-primary-50 border-primary-100">
                    <div className="text-4xl font-black mb-4 text-primary-800">
                        {queue.length > 0 ? queue[0].tokenNumber : '--'}
                    </div>
                    <Button onClick={callNext} disabled={queue.length === 0} className="w-full py-4 text-xl shadow-lg">
                        📢 Call Next
                    </Button>
                </Card>

                <Card className="md:col-span-2 overflow-hidden">
                    <div className="bg-gray-100 p-3 font-bold border-b">Up Next</div>
                    <div className="max-h-96 overflow-y-auto">
                        {queue.length === 0 && <div className="p-8 text-center text-gray-400">Queue is empty</div>}
                        {queue.map((t, i) => (
                            <div key={t.id} className="p-4 border-b flex justify-between items-center hover:bg-gray-50">
                                <div>
                                    <div className="font-bold text-lg">{t.tokenNumber}</div>
                                    <div className="text-xs text-gray-500">{new Date(t.etaTime).toLocaleTimeString()}</div>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => updateStatus(t.id, 'NO_SHOW')}>No Show</Button>
                                    {/* Only show 'Serve' if it was the Called one, but for list view we just show management */}
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
};

// 4. ADMIN DASHBOARD (Simplified)
const AdminDashboard = () => {
    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {['Total Served', 'Pending', 'No Shows', 'Avg Wait'].map(label => (
                    <Card key={label} className="p-4">
                        <div className="text-gray-500 text-sm">{label}</div>
                        <div className="text-2xl font-bold">124</div>
                    </Card>
                ))}
            </div>
            <Card className="p-6">
                <h3 className="font-bold mb-4">Branch Management</h3>
                <p className="text-gray-500">CRUD operations for Branches/Services would go here.</p>
                <div className="mt-4 border p-4 rounded bg-gray-50">
                    <div className="font-mono text-xs">
                        Admin features are implemented in API (`/api/admin/*`).
                        <br/>UI forms omitted for brevity in MVP single-file output.
                    </div>
                </div>
            </Card>
        </div>
    )
}

// 5. LOBBY DISPLAY
const LobbyDisplay = () => {
    const { branchId } = useParams();
    const [serving, setServing] = useState<Token[]>([]);
    const socket = useSocket(branchId);

    useEffect(() => {
        // Poll logic or socket listener for ALL active calls in branch
        // For MVP, we simulate fetching recently called tokens
        const interval = setInterval(() => {
            // In real app, fetch /api/public/queue-status?branchId=...
            // Mock:
        }, 5000);
        return () => clearInterval(interval);
    }, []);
    
    // Listen for real calls
    useEffect(() => {
        if(!socket) return;
        socket.on('token:called', (t: Token) => {
            setServing(prev => [t, ...prev].slice(0, 5));
            // Play sound?
        });
    }, [socket]);

    return (
        <div className="min-h-screen bg-black text-white p-8">
            <h1 className="text-center text-4xl font-bold mb-10 text-primary-500">NOW SERVING</h1>
            <div className="grid grid-cols-1 gap-4 max-w-5xl mx-auto">
                {serving.length === 0 && <div className="text-center text-gray-500 text-2xl">Waiting for next customer...</div>}
                {serving.map((t, i) => (
                    <div key={t.id} className={`flex justify-between items-center p-8 rounded-2xl ${i===0 ? 'bg-primary-600 scale-105 border-4 border-white' : 'bg-gray-800 opacity-80'}`}>
                        <div className="text-6xl font-black">{t.tokenNumber}</div>
                        <div className="text-right">
                            <div className="text-gray-300 text-xl uppercase">Proceed To</div>
                            <div className="text-4xl font-bold text-yellow-400">{t.counter?.name || 'Counter 1'}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// MAIN APP
const App = () => {
    const [lang, setLang] = useState<'en' | 'ur'>('en');
    const toggleLang = () => setLang(l => l === 'en' ? 'ur' : 'en');
    const t = (k: string) => dictionary[k]?.[lang] || k;

    return (
        <LangContext.Provider value={{ lang, toggleLang, t }}>
            <HashRouter>
                <Routes>
                    <Route path="/" element={<Layout><CitizenLanding /></Layout>} />
                    <Route path="/queue/:id" element={<Layout><CitizenQueue /></Layout>} />
                    <Route path="/staff" element={<Layout><StaffDashboard /></Layout>} />
                    <Route path="/admin" element={<Layout><AdminDashboard /></Layout>} />
                    <Route path="/lobby/:branchId" element={<LobbyDisplay />} />
                </Routes>
            </HashRouter>
        </LangContext.Provider>
    );
};

export default App;