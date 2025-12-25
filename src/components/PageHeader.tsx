import type { LucideIcon } from 'lucide-react';
import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, icon: Icon, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 md:mb-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-3">
          {Icon && <Icon className="h-8 w-8 text-primary hidden sm:block" />}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-headline">{title}</h1>
            {description && <p className="text-muted-foreground mt-1">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex-shrink-0 md:ml-4">{actions}</div>}
      </div>
    </div>
  );
}
