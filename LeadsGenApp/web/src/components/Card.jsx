import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const Card = ({ title, children, className }) => {
    return (
        <div className={twMerge("bg-white p-6 rounded-xl shadow-sm border border-slate-200", className)}>
            {title && <h3 className="text-lg font-semibold text-brand-dark mb-4">{title}</h3>}
            {children}
        </div>
    );
};

export default Card;
