import { Route, Routes } from "react-router-dom";
import DevToolsPage from "./pages/dev-tools";
import FirmwareAppDeployments from "./pages/firmware-app-deployments";
import Home from "./pages/index";
import LogsViewer from "./pages/logsviewer";
import Trustchain from "./pages/trustchain";
import PnlCalculator from "./pages/pnl-calculator";

const NotFound = () => <main>Not found</main>;

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/firmware-app-deployments" element={<FirmwareAppDeployments />} />
    <Route path="/logsviewer" element={<LogsViewer />} />
    <Route path="/pnl-calculator" element={<PnlCalculator />} />
    <Route path="/trustchain" element={<Trustchain />} />
    <Route path="/dev-tools" element={<DevToolsPage />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);
