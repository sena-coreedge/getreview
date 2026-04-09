"use client";

import { useState } from "react";
import { ItemStatus, ValidationItem, ComplianceItemListProps } from "@/types/validation";
import { Button } from "@/components/ui/button";
import { ComplianceItemCard } from "./ComplianceItemCard";

type FilterType = ItemStatus | "all";

const FILTER_TABS: { value: FilterType; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "compliant", label: "준수" },
  { value: "non_compliant", label: "미준수" },
  { value: "unverifiable", label: "확인 불가" },
];

export function ComplianceItemList({ items, filter: externalFilter, onItemClick }: ComplianceItemListProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>(externalFilter);

  const filteredItems =
    activeFilter === "all"
      ? items
      : items.filter((item) => item.status === activeFilter);

  const counts: Record<FilterType, number> = {
    all: items.length,
    compliant: items.filter((i) => i.status === "compliant").length,
    non_compliant: items.filter((i) => i.status === "non_compliant").length,
    unverifiable: items.filter((i) => i.status === "unverifiable").length,
  };

  return (
    <div className="space-y-4">
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="검증 항목 필터"
      >
        {FILTER_TABS.map(({ value, label }) => (
          <Button
            key={value}
            variant={activeFilter === value ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveFilter(value)}
            role="tab"
            aria-selected={activeFilter === value}
            aria-label={`${label} 항목 보기 (${counts[value]}개)`}
          >
            {label}
            <span
              className={`ml-1.5 px-1.5 py-0.5 rounded-full text-xs ${
                activeFilter === value
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
              aria-hidden="true"
            >
              {counts[value]}
            </span>
          </Button>
        ))}
      </div>

      {filteredItems.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <p className="text-sm">해당 상태의 항목이 없습니다.</p>
        </div>
      ) : (
        <div
          className="space-y-2"
          role="tabpanel"
          aria-label={`${FILTER_TABS.find((t) => t.value === activeFilter)?.label} 항목 목록`}
        >
          {filteredItems.map((item) => (
            <ComplianceItemCard key={item.id} item={item} onClick={onItemClick} />
          ))}
        </div>
      )}
    </div>
  );
}
