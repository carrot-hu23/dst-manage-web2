import {lazy} from 'react';
import PageBoundary from './components/PageBoundary';
import {Navigate, useRoutes} from 'react-router-dom';

const Login = lazy(() => import('./pages/Login/index.tsx'));
const Backup = lazy(() => import('./pages/Backup/index.jsx'));
const Setting = lazy(() => import('./pages/System/index.jsx'));
const Github = lazy(() => import('./pages/Github/index.jsx'));
const Panel = lazy(() => import('./pages/Panel/index.jsx'));
const Begin = lazy(() => import('./pages/Begin/index.jsx'));
const Link = lazy(() => import('./pages/WebLink/index.jsx'));
const Help = lazy(() => import('./pages/Help/index.jsx'));
const DstServerList = lazy(() => import('./pages/DstServerList/index.jsx'));
const Mod = lazy(() => import('./pages/Mod/index.jsx'));
const PlayerLog = lazy(() => import('./pages/PlayerLog/index.jsx'));
const Layout = lazy(() => import('./layout/index'));
const Dashboard = lazy(() => import('./pages/Dashboard/index.jsx'));
const Preinstall = lazy(() => import('./pages/Tool/Preinstall/index.jsx'));
const Assembly = lazy(() => import('./pages/Tool/Assembly/index.jsx'));
const ClusterIni = lazy(() => import('./pages/Home/ClusterIni/index'));
const Page404 = lazy(() => import('./pages/Page404/index'));
const DstMapData = lazy(() => import('./pages/DstData/DstMapData'));
const Adminlist = lazy(() => import('./pages/Home/Adminlist.tsx'));
const Whitelist = lazy(() => import('./pages/Home/Whitelist.tsx'));
const Blacklist = lazy(() => import('./pages/Home/Blacklist.tsx'));
const UserProfile = lazy(() => import('./layout/UserProfile.jsx'));
const TooManyItemsPlus = lazy(() => import('./pages/TooManyItemsPlus'));
const AddMod = lazy(() => import('./pages/Mod/AddMod/index.jsx'));
const Level2 = lazy(() => import('./pages/Level2/index'));
const ModViewer = lazy(() => import('./pages/ModViewer/index'));
const FlPatch = lazy(() => import('./pages/FlPatch'));

export default function Routes() {
    const routes = useRoutes([
        {
            path: '/',
            element: <Layout/>,
            children: [
                {element: <Navigate to="/panel"/>, index: true,},
                {path: 'dashboard', element: <Dashboard/>},
                {path: 'playerLog', element: <PlayerLog/>},
                {path: 'mod', element: <Mod/>},
                {path: 'panel', element: <Panel/>},
                { path: 'mod/add/:modId', element: <AddMod /> },
                {
                    path: 'home',
                    children: [
                        {path: 'clusterIni', element: <ClusterIni/>},
                        {path: 'adminlist', element: <Adminlist/>},
                        {path: 'whitelist', element: <Whitelist/>},
                        {path: 'blacklist', element: <Blacklist/>},
                    ]
                },
                {
                    path: 'levels',
                    children: [
                        {path: 'levels', element: <Level2/>},
                        {path: 'selectorMod', element: <Assembly/>},
                        {path: 'preinstall', element: <Preinstall/>},
                        {path: 'genMap', element: <DstMapData/>},
                    ]
                },
                {path: 'backup', element: <Backup/>},
                {path: 'setting', element: <Setting/>},
                {path: 'fl-patch', element: <FlPatch/>},
                {path: 'github', element: <Github/>},
                {path: 'help', element: <Help/>},
                {path: 'lobby', element: <DstServerList/>},
                {path: 'userProfile', element: <UserProfile/>},
                {path: 'link', element: <Link/>},
                {path: 'toomanyitemsplus', element: <TooManyItemsPlus/>},
                {path: '404', element: <Page404/>},
                {path: 'level2', element: <Level2 />},
                {path: 'mod2', element: <ModViewer />},
            ],
        },
        {
            path: 'login',
            element: <Login/>,
        },
        {
            path: 'init',
            element: <Begin/>,
        },
        {
            path: '*',
            element: <Navigate to="/404" replace/>,
        },
    ]);
    return <PageBoundary>{routes}</PageBoundary>;
}
