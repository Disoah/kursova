import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import GeneratorPage from './pages/GeneratorPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import IdeaDetailsPage from './pages/IdeaDetailsPage.jsx';
import FavoritesPage from './pages/FavoritesPage.jsx';
import RecipientsPage from './pages/RecipientsPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import IdeaEditorPage from './pages/IdeaEditorPage.jsx';
import StatsPage from './pages/StatsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="generator" element={<GeneratorPage />} />
        <Route path="results/:id" element={<ResultsPage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="ideas/:id" element={<IdeaDetailsPage />} />
        <Route path="favorites" element={<FavoritesPage />} />
        <Route path="recipients" element={<RecipientsPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="admin/new" element={<IdeaEditorPage />} />
        <Route path="admin/edit/:id" element={<IdeaEditorPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
