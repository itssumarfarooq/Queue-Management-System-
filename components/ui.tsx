import React from 'react';

// --- BUTTON ---
export const Button = ({ children, variant = 'primary', className = '', ...props }: any) => {
    const base = "px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2";
    const vars = {
        primary: "bg-primary-600 text-white hover:bg-primary-700",
        outline: "border-2 border-primary-600 text-primary-600 hover:bg-green-50",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        ghost: "bg-gray-100 text-gray-700 hover:bg-gray-200"
    };
    return <button className={`${base} ${vars[variant]} ${className}`} {...props}>{children}</button>;
};

// --- INPUT ---
export const Input = ({ label, ...props }: any) => (
    <div className="mb-3">
        {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>}
        <input className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500 outline-none" {...props} />
    </div>
);

// --- CARD ---
export const Card = ({ children, className = '' }: any) => (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}>{children}</div>
);

// --- SPINNER ---
export const Spinner = () => (
    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
);
