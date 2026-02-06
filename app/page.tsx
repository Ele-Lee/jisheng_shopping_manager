import Link from "next/link";
import {
  Upload,
  History,
  FileSpreadsheet,
  Database,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  // 这些数据在实际应用中将从数据库获取
  const stats = {
    totalImports: 0,
    successfulImports: 0,
    failedImports: 0,
    totalRows: 0,
  };

  const recentImports: Array<{
    id: number;
    fileName: string;
    targetTable: string;
    status: "completed" | "failed" | "processing";
    createdAt: string;
  }> = [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">仪表盘</h1>
          <p className="text-muted-foreground">
            欢迎使用 Excel 解析落库服务
          </p>
        </div>
        <Button asChild>
          <Link href="/import">
            <Upload className="mr-2 h-4 w-4" />
            开始导入
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总导入次数</CardTitle>
            <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalImports}</div>
            <p className="text-xs text-muted-foreground">所有导入任务</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">成功导入</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.successfulImports}</div>
            <p className="text-xs text-muted-foreground">成功完成的任务</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">失败导入</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.failedImports}</div>
            <p className="text-xs text-muted-foreground">失败的任务</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">导入总行数</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRows}</div>
            <p className="text-xs text-muted-foreground">成功写入数据库</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Imports */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>快速操作</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Link
              href="/import"
              className="flex items-center gap-4 rounded-lg border p-4 transition-colors hover:bg-muted"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Upload className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="font-medium">导入 Excel</div>
                <div className="text-sm text-muted-foreground">
                  上传并解析 Excel 文件
                </div>
              </div>
            </Link>

            <Link
              href="/history"
              className="flex items-center gap-4 rounded-lg border p-4 transition-colors hover:bg-muted"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <History className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="font-medium">查看历史</div>
                <div className="text-sm text-muted-foreground">
                  浏览导入历史记录
                </div>
              </div>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Imports */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>最近导入</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/history">查看全部</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentImports.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <FileSpreadsheet className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-sm text-muted-foreground">
                  暂无导入记录
                </p>
                <Button className="mt-4" asChild>
                  <Link href="/import">开始第一次导入</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {recentImports.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="text-sm font-medium">
                          {item.fileName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {item.targetTable} · {item.createdAt}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`text-xs font-medium ${
                        item.status === "completed"
                          ? "text-green-500"
                          : item.status === "failed"
                          ? "text-red-500"
                          : "text-yellow-500"
                      }`}
                    >
                      {item.status === "completed"
                        ? "成功"
                        : item.status === "failed"
                        ? "失败"
                        : "处理中"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Supported Tables */}
      <Card>
        <CardHeader>
          <CardTitle>支持的数据表</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-blue-500" />
                <span className="font-medium">departments</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                部门信息表 - 包含部门名称、描述等
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-green-500" />
                <span className="font-medium">users</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                用户信息表 - 包含用户名、联系方式、地址等
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-purple-500" />
                <span className="font-medium">products</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                产品信息表 - 包含产品名称、价格、库存等
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
