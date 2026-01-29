import React from 'react';

const RadialProgress = ({
    percentage,
    value,
    label,
    subLabel,
    color = "text-blue-500",
    trackColor = "text-slate-100",
    size = 120,
    strokeWidth = 10,
    onClick
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percentage / 100) * circumference;

    return (
        <div
            className={`flex flex-col items-center justify-center p-4 ${onClick ? 'cursor-pointer hover:scale-105 transition-transform' : ''}`}
            onClick={onClick}
        >
            <div className="relative" style={{ width: size, height: size }}>
                {/* Track Circle */}
                <svg className="w-full h-full transform -rotate-90">
                    <circle
                        className={trackColor}
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        fill="transparent"
                        r={radius}
                        cx={size / 2}
                        cy={size / 2}
                    />
                    {/* Progress Circle */}
                    <circle
                        className={`${color} transition-all duration-1000 ease-out`}
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        fill="transparent"
                        r={radius}
                        cx={size / 2}
                        cy={size / 2}
                    />
                </svg>
                {/* Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-bold text-slate-800">{value}</span>
                    {subLabel && <span className="text-xs text-slate-400">{subLabel}</span>}
                </div>
            </div>
            <span className="mt-2 text-sm font-medium text-slate-500">{label}</span>
        </div>
    );
};

export default RadialProgress;
