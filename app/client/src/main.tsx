import './monaco-init.ts'
import '@ant-design/v5-patch-for-react-19'
import '@/assets/styles/global.css'
import '@/assets/styles/global.scss'
import '@/lib/init'

import App from './App.tsx'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(<App />)
