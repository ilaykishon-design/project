import { useEffect, useState } from 'react';

export default function Clock() {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(id);
    }, []);

    return (
        <div className="grid grid-cols-2 border-t border-white/10 font-mono">
            <div className="py-4">
                <p className="text-[10px] tracking-widest text-gray-500">TIME</p>
                <p className="text-xl text-white tabular-nums">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
            <div className="py-4 border-l border-white/10 pl-4">
                <p className="text-[10px] tracking-widest text-gray-500">DATE</p>
                <p className="text-xl text-white tabular-nums">{now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase()}</p>
            </div>
        </div>
    );
}
