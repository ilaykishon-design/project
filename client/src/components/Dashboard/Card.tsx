import type { CardProps } from '../../types/dashboard';

export default function Card({ title, action, children, className = '' }: CardProps) {
    return (
        <section className={`bg-white rounded-lg border border-gray-200 ${className}`}>
            {(title || action) && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-gray-100">
                    {title && <p className="font-semibold text-gray-900">{title}</p>}
                    {action}
                </div>
            )}
            <div className="p-5">{children}</div>
        </section>
    );
}
