import { Route, Switch } from "wouter";
import { Layout } from "./components/Layout";
import Dashboard from "./pages/dashboard";
import NewsPage from "./pages/news";
import CalendarPage from "./pages/calendar";
import AnalysisPage from "./pages/analysis";
import ReportPage from "./pages/report";
import ScorecardPage from "./pages/scorecard";
import EconomicDataPage from "./pages/economic-data";

function App() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/scorecard/:category" component={ScorecardPage} />
        <Route path="/scorecard" component={ScorecardPage} />
        <Route path="/economic/:type" component={EconomicDataPage} />
        <Route path="/news" component={NewsPage} />
        <Route path="/calendar" component={CalendarPage} />
        <Route path="/analysis" component={AnalysisPage} />
        <Route path="/report" component={ReportPage} />
        {/* catch-all stubs for unbuilt sections */}
        <Route path="/:rest*" component={StubPage} />
      </Switch>
    </Layout>
  );
}

function StubPage() {
  return (
    <div className="p-8 text-[#333] text-sm">Coming soon...</div>
  );
}

export default App;
