import { Construction } from "lucide-react";

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export default function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="page-eyebrow">TOURIST SAFETY MANAGEMENT</p>
          <h1>{title}</h1>
          <p className="page-description">{description}</p>
        </div>
      </div>

      <div className="coming-soon-card">
        <div className="coming-soon-icon">
          <Construction size={32} />
        </div>
        <h2>{title}</h2>
        <p>
          This module will be developed and connected to the backend in the
          upcoming implementation steps.
        </p>
      </div>
    </div>
  );
}
