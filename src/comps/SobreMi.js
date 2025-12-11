import React from 'react';

function SobreMi() {
    return (
        <div style={{
            width: '100%',
            maxWidth: '1000px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '30px'
        }}>

            {/* Header Profile */}
            <div className="glass-panel" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '30px',
                padding: '30px',
                flexWrap: 'wrap'
            }}>
                <div style={{
                    width: '120px',
                    height: '120px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--primary), #a855f7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '3rem',
                    fontWeight: 'bold',
                    color: 'white',
                    boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)'
                }}>
                    <img src="rikelmer.jpg" alt="" style={{ width: '120%', height: '120%', objectFit: 'cover', borderRadius: '50%' }} />
                </div>
                <div style={{ flex: 1 }}>
                    <h1 style={{ marginBottom: '10px', fontSize: '2.5rem' }}>Riquelmer Añez</h1>
                    <h2 style={{ fontSize: '1.4rem', color: 'var(--primary)', fontWeight: '500' }}>Full Stack Developer</h2>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', fontSize: '1.05rem', maxWidth: '700px' }}>
                        Desarrollador apasionado por crear experiencias web interactivas y eficientes.
                        Especializado en el ecosistema React, con un fuerte enfoque en UI/UX moderna,
                        rendimiento y código limpio. Me encanta transformar ideas complejas en interfaces
                        simples y elegantes.
                    </p>
                    <div style={{ marginTop: '20px', display: 'flex', gap: '15px' }}>
                        <a href="https://www.linkedin.com/in/riquelmer-a%C3%B1ez-5551b01a5/" target="_blank" rel="noreferrer" className="btn btn-primary" style={{ textDecoration: 'none' }}>
                            LinkedIn
                        </a>
                        <button className="btn btn-glass">Contactar</button>
                    </div>
                </div>
            </div>

            {/* Skills & Experience */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>

                {/* Tech Stack */}
                <div className="glass-panel">
                    <h3 style={{ borderBottom: '1px solid var(--panel-border)', paddingBottom: '10px', marginBottom: '15px' }}>
                        🛠️ Tech Stack
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                        {['React', 'JavaScript (ES6+)', 'Node.js', 'HTML5 & CSS3', 'Git', 'UI/UX Design', 'Canvas API', 'Java', 'Spring Boot', 'MySql', 'Postgres', 'Azure', 'Fabric', 'Python', 'KQL', 'SSIS', 'Hibernate'].map(skill => (
                            <span key={skill} style={{
                                background: 'rgba(255,255,255,0.05)',
                                padding: '6px 12px',
                                borderRadius: '20px',
                                fontSize: '0.9rem',
                                border: '1px solid var(--panel-border)',
                                color: 'var(--text-main)'
                            }}>
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Education / About */}
                <div className="glass-panel">
                    <h3 style={{ borderBottom: '1px solid var(--panel-border)', paddingBottom: '10px', marginBottom: '15px' }}>
                        🎓 Sobre Mí
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
                        Siempre en constante aprendizaje, me mantengo al día con las últimas tendencias del desarrollo frontend.
                        Disfruto resolviendo problemas lógicos y optimizando el rendimiento de las aplicaciones.
                        Mi objetivo es construir software que no solo funcione bien, sino que también inspire.
                    </p>
                </div>

            </div>

        </div>
    );
}

export default SobreMi;
