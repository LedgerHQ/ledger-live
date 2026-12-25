import { useNavigate } from "react-router-dom";
import { Tile, TileContent, TileTitle, TileDescription, Spot } from "@ledgerhq/lumen-ui-react";
import {
  Apps,
  ChartPie,
  LedgerLogo,
  ListEye,
  ShieldLock,
  Tools,
} from "@ledgerhq/lumen-ui-react/symbols";

type Tool = {
  to: string;
  title: string;
  /** Omit when the title already says what the tool does. */
  description?: string;
  icon: typeof Tools;
};

const tools: Tool[] = [
  {
    to: "/logsviewer",
    title: "Logs Viewer",
    description: "Inspect and replay exported logs.",
    icon: ListEye,
  },
  {
    to: "/pnl-calculator",
    title: "PnL Calculator",
    description: "Simulate profit and loss scenarios.",
    icon: ChartPie,
  },
  {
    to: "/trustchain",
    title: "Trustchain",
    description: "Manage trustchain members and keys.",
    icon: ShieldLock,
  },
  {
    to: "/dev-tools",
    title: "Dev Tools",
    description: "Feature flags and developer settings.",
    icon: Tools,
  },
  {
    to: "/firmware-app-deployments",
    title: "Firmware App Deployments",
    icon: Apps,
  },
];

export default function Home() {
  const navigate = useNavigate();

  return (
    <main className="bg-canvas min-h-screen px-24 py-48">
      <div className="mx-auto flex w-full max-w-960 flex-col gap-32">
        <header className="flex flex-col items-center gap-8 text-center">
          <div className="flex items-center gap-12">
            <LedgerLogo size={32} className="text-base" />
            <h1 className="heading-2 text-base">Web Tools</h1>
          </div>
          <p className="body-2 text-muted">Internal utilities for Ledger Live developers.</p>
        </header>

        <div className="grid grid-cols-1 gap-16 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map(tool => (
            <Tile
              key={tool.to}
              appearance="card"
              aria-label={tool.title}
              onClick={() => navigate(tool.to)}
            >
              <Spot icon={tool.icon} />
              <TileContent>
                <TileTitle>{tool.title}</TileTitle>
                {tool.description ? <TileDescription>{tool.description}</TileDescription> : null}
              </TileContent>
            </Tile>
          ))}
        </div>
      </div>
    </main>
  );
}
