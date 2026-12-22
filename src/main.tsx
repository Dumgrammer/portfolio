import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { followMoved } from './moved'
import './index.css'

followMoved()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
