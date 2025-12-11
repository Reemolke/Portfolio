import React, { useState } from 'react';
import Pong from './Pong';
import TowerDefense from './towerDefense';
import { useLanguage } from '../context/LanguageContext';

function Proyectos() {
    const [activeTab, setActiveTab] = useState('TD'); // 'TD' or 'Pong'
    const { t } = useLanguage();

    return (
        <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            maxWidth: '1600px',
            margin: '0 auto'
        }}>
            {/* Sub-Navigation */}
            <div className="glass-panel" style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '20px',
                padding: '15px',
                borderRadius: 'var(--radius-lg)'
            }}>
                <button
                    onClick={() => setActiveTab('TD')}
                    className={`btn ${activeTab === 'TD' ? 'btn-primary' : 'btn-glass'}`}
                >
                    🏰 {t('projects.tabs.towerDefense')}
                </button>
                <button
                    onClick={() => setActiveTab('Pong')}
                    className={`btn ${activeTab === 'Pong' ? 'btn-primary' : 'btn-glass'}`}
                >
                    🏓 {t('projects.tabs.pong')}
                </button>
            </div>

            {/* Content Area */}
            <div style={{ flex: 1, width: '100%' }}>
                {activeTab === 'TD' && <TowerDefense />}
                {activeTab === 'Pong' && <Pong />}
            </div>
        </div>
    );
}

export default Proyectos;
