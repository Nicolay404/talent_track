import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const DigitalClock: React.FC = () => {
    const { i18n } = useTranslation();
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const formatTime = (date: Date) => {
        return new Intl.DateTimeFormat(i18n.language, {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        }).format(date);
    };

    const formatDate = (date: Date) => {
        return new Intl.DateTimeFormat(i18n.language, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).format(date);
    };

    // Capitalize first letter of the date
    const dateString = formatDate(time);
    const capitalizedDate = dateString.charAt(0).toUpperCase() + dateString.slice(1);

    return (
        <div className="flex flex-col items-center justify-center mb-6">
            <div className="text-4xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                {formatTime(time)}
            </div>
            <div className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mt-1 tracking-widest">
                {capitalizedDate}
            </div>
        </div>
    );
};

export default DigitalClock;
