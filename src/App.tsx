import {BrowserRouter,Route,Routes} from "react-router-dom";
import {AppLayout} from "./components/layout/AppLayout";
import {DashboardPage} from "./pages/DashboardPage";
import {PracticesPage} from "./pages/PracticesPage";
import {PracticeDetailPage} from "./pages/PracticeDetailPage";
import {NewPracticePage} from "./pages/NewPracticePage";
import {MapsPage} from "./pages/MapsPage";
import {MapDetailPage} from "./pages/MapDetailPage";
import {NewMapPage} from "./pages/NewMapPage";
import {StorageRulesPage} from "./pages/StorageRulesPage";
import {AuthProvider,RequireAuth,RequirePermission} from "./auth/AuthContext";
import {PublicHomePage,PrivateHomePage,ProfilePage} from "./pages/HomePage";
import {UsersPage} from "./pages/UsersPage";
import {ResourcesPage,InvoicesPage} from "./pages/BusinessPages";
import "./App.css";
import "./storage/storage.css";
import "./auth/auth.css";
function App(){return <AuthProvider><BrowserRouter><Routes><Route path="/" element={<PublicHomePage/>}/><Route element={<RequireAuth/>}><Route element={<AppLayout/>}><Route path="/home" element={<PrivateHomePage/>}/><Route path="/profile" element={<ProfilePage/>}/><Route element={<RequirePermission permission="read"/>}><Route path="/dashboard" element={<DashboardPage/>}/><Route path="/practices" element={<PracticesPage/>}/><Route path="/practices/:id" element={<PracticeDetailPage/>}/><Route path="/maps" element={<MapsPage/>}/><Route path="/maps/:id" element={<MapDetailPage/>}/><Route path="/invoices" element={<InvoicesPage/>}/><Route path="/resources/:kind" element={<ResourcesPage/>}/><Route element={<RequirePermission permission="write"/>}><Route path="/practices/new" element={<NewPracticePage/>}/><Route path="/maps/new" element={<NewMapPage/>}/></Route></Route><Route element={<RequirePermission admin/>}><Route path="/configuration/storage" element={<StorageRulesPage/>}/><Route path="/configuration/users" element={<UsersPage/>}/></Route></Route></Route><Route path="*" element={<PublicHomePage/>}/></Routes></BrowserRouter></AuthProvider>;}
export default App;
