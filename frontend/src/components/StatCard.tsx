import { ReactNode } from 'react';

type Props = { title: string; value: string | number; hint: string; icon: ReactNode };

export function StatCard({ title, value, hint, icon }: Props) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <p>{title}</p>
        <h3>{value}</h3>
        <span>{hint}</span>
      </div>
    </div>
  );
}
