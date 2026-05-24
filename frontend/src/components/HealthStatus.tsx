"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchHealth, type HealthResponse } from "@/lib/api";

type HealthState =
  | { status: "loading" }
  | { status: "connected"; data: HealthResponse }
  | { status: "error"; message: string };

export function HealthStatus() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });

  const checkHealth = useCallback(async () => {
    setHealth({ status: "loading" });
    try {
      const data = await fetchHealth();
      setHealth({ status: "connected", data });
    } catch (error) {
      setHealth({
        status: "error",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchHealth()
      .then((data) => {
        if (!cancelled) {
          setHealth({ status: "connected", data });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setHealth({
            status: "error",
            message: error instanceof Error ? error.message : "未知错误",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-3">
          后端连接状态
          {health.status === "loading" && (
            <Badge variant="secondary">检测中...</Badge>
          )}
          {health.status === "connected" && (
            <Badge className="bg-green-600 hover:bg-green-600">后端已连接</Badge>
          )}
          {health.status === "error" && (
            <Badge variant="destructive">连接失败</Badge>
          )}
        </CardTitle>
        <CardDescription>
          调用 <code className="text-xs">GET /health</code> 检测 FastAPI 服务
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {health.status === "connected" && (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">status</dt>
              <dd className="font-mono">{health.data.status}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">service</dt>
              <dd className="font-mono">{health.data.service}</dd>
            </div>
          </dl>
        )}

        {health.status === "error" && (
          <p className="text-sm text-destructive">{health.message}</p>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={() => void checkHealth()}
          disabled={health.status === "loading"}
        >
          重新检测
        </Button>
      </CardContent>
    </Card>
  );
}
