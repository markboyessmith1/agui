"use client";

import { memo, useState } from "react";
import { type Artifact } from "@/types/projects";

interface DashboardViewProps {
  artifact: Artifact;
  /** When true, renders in a compact mode suitable for canvas embedding */
  embedded?: boolean;
}

// Sample dashboard widget component
function DashboardWidget({ 
  title, 
  value, 
  change, 
  color 
}: { 
  title: string; 
  value: string; 
  change?: string; 
  color: string;
}) {
  return (
    <div className="bg-gray-50 rounded-lg p-4 flex flex-col">
      <span className="text-xs text-gray-500 font-medium uppercase tracking-wide">{title}</span>
      <span className="text-2xl font-bold text-gray-900 mt-1">{value}</span>
      {change && (
        <span className={`text-xs mt-1 ${color}`}>{change}</span>
      )}
    </div>
  );
}

// Simple bar chart component
function SimpleBarChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const maxValue = Math.max(...data.map(d => d.value));
  
  return (
    <div className="flex items-end gap-2 h-full px-2 pb-2">
      {data.map((item, index) => (
        <div key={index} className="flex-1 flex flex-col items-center gap-1">
          <div 
            className="w-full rounded-t transition-all duration-300"
            style={{ 
              height: `${(item.value / maxValue) * 100}%`,
              backgroundColor: item.color,
              minHeight: 4,
            }}
          />
          <span className="text-xs text-gray-500 truncate w-full text-center">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

function DashboardViewInner({ artifact, embedded = false }: DashboardViewProps) {
  // Sample data - in a real implementation, this would come from artifact.data
  const [widgets] = useState([
    { title: "Total Users", value: "12,543", change: "+12.5%", color: "text-green-600" },
    { title: "Revenue", value: "$45.2K", change: "+8.2%", color: "text-green-600" },
    { title: "Active Sessions", value: "1,234", change: "-2.1%", color: "text-red-600" },
    { title: "Conversion", value: "3.24%", change: "+0.5%", color: "text-green-600" },
  ]);

  const [chartData] = useState([
    { label: "Mon", value: 65, color: "#3B82F6" },
    { label: "Tue", value: 85, color: "#3B82F6" },
    { label: "Wed", value: 45, color: "#3B82F6" },
    { label: "Thu", value: 90, color: "#3B82F6" },
    { label: "Fri", value: 70, color: "#3B82F6" },
    { label: "Sat", value: 55, color: "#3B82F6" },
    { label: "Sun", value: 40, color: "#3B82F6" },
  ]);

  // Embedded mode: compact layout for canvas
  if (embedded) {
    return (
      <div className="h-full flex flex-col bg-white p-3 overflow-auto">
        {/* Compact widget grid */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {widgets.slice(0, 4).map((widget, index) => (
            <div key={index} className="bg-gray-50 rounded-lg p-2">
              <span className="text-xs text-gray-500 block truncate">{widget.title}</span>
              <span className="text-lg font-bold text-gray-900">{widget.value}</span>
            </div>
          ))}
        </div>
        
        {/* Compact chart */}
        <div className="flex-1 min-h-[100px]">
          <SimpleBarChart data={chartData} />
        </div>
      </div>
    );
  }

  // Full mode: standard dashboard layout
  return (
    <div className="h-full flex flex-col bg-white p-6 overflow-auto">
      {/* Widget grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {widgets.map((widget, index) => (
          <DashboardWidget key={index} {...widget} />
        ))}
      </div>
      
      {/* Chart section */}
      <div className="flex-1 bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-4">Weekly Activity</h3>
        <div className="h-[calc(100%-2rem)]">
          <SimpleBarChart data={chartData} />
        </div>
      </div>
    </div>
  );
}

export const DashboardView = memo(DashboardViewInner);
