import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { ShieldCheck, AlertCircle, Database, Layers } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { SpotlightCard } from "../components/UiverseComponents";
import { StatCard, ChartCard } from "../components/ui/DashboardKit";
import { MURA_DATASET_STATS } from "../data/researchData";

export default function DatasetExplorer() {
  const { isDark } = useTheme();
  const [selectedRegion, setSelectedRegion] = useState(MURA_DATASET_STATS.categories[0].name);

  const activeCategory =
    MURA_DATASET_STATS.categories.find((c) => c.name === selectedRegion) ||
    MURA_DATASET_STATS.categories[0];

  const regionChartData = MURA_DATASET_STATS.categories.map((c) => ({
    name: c.name.split(" ")[0],
    Normal: c.normalStudies,
    Abnormal: c.abnormalStudies,
  }));

  const validPieData = [
    { name: "Normal Studies", value: MURA_DATASET_STATS.validSplit.normalStudies, color: "#178582" },
    {
      name: "Abnormal Studies",
      value: MURA_DATASET_STATS.validSplit.abnormalStudies,
      color: "#BFA181",
    },
  ];

  const axisColor = isDark ? "#D5DCE1" : "#33485C";
  const gridColor = isDark ? "rgba(213, 220, 225, 0.12)" : "rgba(10, 24, 40, 0.10)";
  const tooltipStyle = {
    backgroundColor: isDark ? "#15283A" : "#FFFFFF",
    borderColor: isDark ? "rgba(191,161,129,0.35)" : "#E2DDD4",
    borderRadius: "12px",
    color: isDark ? "#FFFFFF" : "#0A1828",
    fontSize: "12px",
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <AnimatedSectionHeading
          badge="STANFORD ML GROUP BENCHMARK"
          title="MURA Dataset Explorer"
          subtitle="Breakdown of 40,005 musculoskeletal radiographs across 7 upper-extremity anatomical categories."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Radiographs"
          value={MURA_DATASET_STATS.totalRadiographs}
          subtitle={`${MURA_DATASET_STATS.totalStudies.toLocaleString()} clinical studies`}
          icon={Database}
          accent="turquoise"
        />
        <StatCard
          label="Training Split"
          value={MURA_DATASET_STATS.trainSplit.images}
          subtitle={`${MURA_DATASET_STATS.trainSplit.studies.toLocaleString()} studies`}
          icon={Layers}
          accent="turquoise"
        />
        <StatCard
          label="Validation Split"
          value={MURA_DATASET_STATS.validSplit.images}
          subtitle={`${MURA_DATASET_STATS.validSplit.studies.toLocaleString()} patient-isolated`}
          icon={ShieldCheck}
          accent="gold"
        />
        <StatCard
          label="Anatomical Regions"
          value={MURA_DATASET_STATS.categories.length}
          subtitle="Wrist, Elbow, Shoulder, Hand +3"
          icon={Layers}
          accent="gold"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ChartCard
            title="Study Distribution by Anatomical Region"
            subtitle="Normal vs. abnormal studies across upper-extremity zones"
            badge="7 CATEGORIES"
          >
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="Normal" stackId="a" fill="#178582" />
                  <Bar dataKey="Abnormal" stackId="a" fill="#BFA181" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-5">
          <ChartCard
            title="Validation Class Balance"
            subtitle={`Official validation split (${MURA_DATASET_STATS.validSplit.studies.toLocaleString()} studies)`}
            badge="BALANCED SPLIT"
          >
            <div className="h-80 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={validPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name.split(" ")[0]} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {validPieData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      <SpotlightCard className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Anatomical Region Deep Dive
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Select a region to inspect radiograph counts and normal/abnormal proportions.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MURA_DATASET_STATS.categories.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedRegion(c.name)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
                  selectedRegion === c.name
                    ? "bg-[#178582] text-white"
                    : "bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                {c.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
              Total Radiographs
            </span>
            <div className="text-2xl font-mono font-bold text-[var(--text-primary)]">
              {activeCategory.totalImages.toLocaleString()}
            </div>
            <p className="text-xs text-[#178582]">Multiple views per clinical study</p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] font-mono uppercase text-[#178582]">
              Normal Studies
            </span>
            <div className="text-2xl font-mono font-bold text-[#178582]">
              {activeCategory.normalStudies.toLocaleString()}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {(
                (activeCategory.normalStudies /
                  (activeCategory.normalStudies + activeCategory.abnormalStudies)) *
                100
              ).toFixed(1)}
              % of category
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] font-mono uppercase text-[#BFA181]">
              Abnormal Studies
            </span>
            <div className="text-2xl font-mono font-bold text-[#BFA181]">
              {activeCategory.abnormalStudies.toLocaleString()}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {(
                (activeCategory.abnormalStudies /
                  (activeCategory.normalStudies + activeCategory.abnormalStudies)) *
                100
              ).toFixed(1)}
              % of category
            </p>
          </div>
        </div>
      </SpotlightCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="fracture-card rounded-2xl p-5 space-y-2">
          <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#178582]" />
            <span>Data Leakage Prevention</span>
          </h4>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Patient IDs are strictly isolated across training and validation partitions, with at
            most one radiograph per patient sampled in the paired evaluation subset.
          </p>
        </div>

        <div className="fracture-card rounded-2xl p-5 space-y-2">
          <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#BFA181]" />
            <span>Domain Shift Considerations</span>
          </h4>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            YOLOv7 was trained on GRAZPEDWRI-DX pediatric wrist radiographs, whereas MURA
            classification backbones cover all 7 upper-extremity anatomical zones.
          </p>
        </div>
      </div>
    </div>
  );
}
