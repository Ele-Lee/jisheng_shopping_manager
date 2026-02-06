"use client";

import { useState } from "react";
import { HistoryTable } from "@/components/history/HistoryTable";
import { HistoryDetail } from "@/components/history/HistoryDetail";

export default function HistoryPage() {
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const handleViewDetail = (taskId: number) => {
    setSelectedTaskId(taskId);
  };

  const handleBack = () => {
    setSelectedTaskId(null);
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">导入历史</h1>
        <p className="text-muted-foreground">
          查看所有导入任务的历史记录和详情
        </p>
      </div>

      {/* 内容区域 */}
      {selectedTaskId ? (
        <HistoryDetail taskId={selectedTaskId} onBack={handleBack} />
      ) : (
        <HistoryTable onViewDetail={handleViewDetail} />
      )}
    </div>
  );
}
