"use client";

import { useState, useEffect } from "react";
import { Plus, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

interface User {
  id: number;
  username: string;
  departmentId: number | null;
  points: number;
  type: string | null;
  phone: string | null;
  city: string | null;
}

export default function UsersPage() {
  const [data, setData] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/data/users");
      const result = await response.json();
      if (result.success) {
        setData(result.data || []);
      } else {
        setError(result.error?.message || "加载失败");
      }
    } catch (err) {
      setError("网络错误");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-6 w-6" />
            用户管理
          </h1>
          <p className="text-muted-foreground">查看和管理用户数据</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadData}>
            <RefreshCw className="mr-2 h-4 w-4" />
            刷新
          </Button>
          <Link href="/import">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              导入数据
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">用户列表</CardTitle>
          <CardDescription>共 {data.length} 条记录</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="py-12 text-center text-muted-foreground">
              {error}
            </div>
          ) : data.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              暂无数据，请先导入
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">ID</TableHead>
                    <TableHead>用户名</TableHead>
                    <TableHead className="w-24">积分</TableHead>
                    <TableHead>电话</TableHead>
                    <TableHead>城市</TableHead>
                    <TableHead className="w-24">类型</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono">{item.id}</TableCell>
                      <TableCell className="font-medium">{item.username}</TableCell>
                      <TableCell>{item.points}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {item.phone || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {item.city || "-"}
                      </TableCell>
                      <TableCell>
                        {item.type ? (
                          <Badge variant="outline">{item.type}</Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
