import React from 'react';
import {
  Zap,
  Wrench,
  Wind,
  Hammer,
  Layers,
  Paintbrush,
  Shield,
  Cpu,
  Sparkles
} from 'lucide-react';

const ICON_MAP = {
  electrical: Zap,
  plumbing: Wrench,
  ac_hvac: Wind,
  carpentry: Hammer,
  masonry: Layers,
  painting: Paintbrush,
  welding: Shield,
  appliances: Cpu,
  cleaning_labor: Sparkles
};

export default function TradeIcon({ tradeId, size = 20 }) {
  const IconComp = ICON_MAP[tradeId] || Wrench;
  return <IconComp size={size} />;
}
