"use client";

import { CheckCircle2, XCircle, HelpCircle, Download } from "lucide-react";
import { ComplianceDashboardProps, ValidationItem } from "@/types/validation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ComplianceGauge } from "./ComplianceGauge";
import { ComplianceItemList } from "./ComplianceItemList";
import { ExportMenu } from "@/components/export/ExportMenu";

function StatCard({
  icon: Icon,
  label,
  count,
  colorClass,
}: {
  icon: React.ElementType;
  label: string;
  count: number;
  colorClass: string;
}) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`p-2 rounded-full ${colorClass}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-2xl font-bold">{count}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function ComplianceDashboard({ validationResult, onExport }: ComplianceDashboardProps) {
  const handleItemClick = (_item: ValidationItem) => {
    // ComplianceItemCard 내부에서 Dialog로 처리
  };

  const completedAt = validationResult.completedAt
    ? new Date(validationResult.completedAt).toLocaleString("ko-KR")
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">검증 결과</h2>
          {completedAt && (
            <p className="text-sm text-muted-foreground">완료: {completedAt}</p>
          )}
        </div>
        <ExportMenu validationId={validationResult.id} onExport={onExport} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-1 flex items-center justify-center p-6">
          <ComplianceGauge rate={validationResult.complianceRate} size="lg" />
        </Card>

        <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon={CheckCircle2}
            label="준수"
            count={validationResult.compliantCount}
            colorClass="bg-green-100 text-green-700"
          />
          <StatCard
            icon={XCircle}
            label="미준수"
            count={validationResult.nonCompliantCount}
            colorClass="bg-red-100 text-red-700"
          />
          <StatCard
            icon={HelpCircle}
            label="확인 불가"
            count={validationResult.unverifiableCount}
            colorClass="bg-gray-100 text-gray-600"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            검증 항목 목록{" "}
            <span className="text-sm font-normal text-muted-foreground">
              (총 {validationResult.totalItems}개)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ComplianceItemList
            items={validationResult.items}
            filter="all"
            onItemClick={handleItemClick}
          />
        </CardContent>
      </Card>
    </div>
  );
}
