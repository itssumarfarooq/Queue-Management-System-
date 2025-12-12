export interface Branch {
    id: string;
    name: string;
    city: string;
    address: string;
    services: Service[];
}

export interface Service {
    id: string;
    name: string;
    avgHandleMinutes: number;
}

export interface Token {
    id: string;
    tokenNumber: string;
    etaTime: string;
    status: 'PENDING' | 'CALLED' | 'COMPLETED' | 'NO_SHOW' | 'PAUSED' | 'REQUEUED';
    service: Service;
    branch: Branch;
    counter?: { name: string };
}

export interface User {
    id: string;
    name: string;
    role: 'ADMIN' | 'STAFF';
    branchId: string;
}