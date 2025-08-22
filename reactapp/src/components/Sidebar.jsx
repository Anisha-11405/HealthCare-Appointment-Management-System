

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useUser } from "../App";
import "./Sidebar.css";

const Sidebar = () => {
  const location = useLocation();
  const { user } = useUser();

  const isActive = (path) => {
    return location.pathname === path ? "sidebar-link active" : "sidebar-link";
  };

  const getMenuItems = () => {
    const items = [];

    items.push(
      { path: "/", label: "🏠 Dashboard", roles: ['PATIENT', 'DOCTOR', 'ADMIN'] },
      { path: "/appointments", label: "📅 Appointments", roles: ['PATIENT', 'DOCTOR', 'ADMIN'] }
    );

    if (user?.role === 'PATIENT') {
      items.splice(2, 0, 
        { path: "/book", label: "➕ Book Appointment", roles: ['PATIENT'] },
        { path: "/doctors", label: "👨‍⚕️ Find Doctors", roles: ['PATIENT'] }
      );
    }

    if (user?.role === 'DOCTOR') {
      items.splice(2, 0,
        { path: "/doctor/profile", label: "⚕️ My Profile", roles: ['DOCTOR'] },
        { path: "/my-patients", label: "👥 My Patients", roles: ['DOCTOR'] },
        { path: "/set-availability", label: "⏰ Set Availability", roles: ['DOCTOR'] }
      );
    }

    if (user?.role === 'ADMIN') {
      items.splice(2, 0,
        { path: "/book", label: "➕ Book Appointment", roles: ['ADMIN'] },
        { path: "/doctors", label: "👨‍⚕️ Find Doctors", roles: ['ADMIN'] },
        { path: "/admin/doctors", label: "🏥 Doctor Management", roles: ['ADMIN'] },
        { path: "/patients", label: "👥ำManage Patients", roles: ['ADMIN'] }
      );
    }

    return items.filter(item => item.roles.includes(user?.role));
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h3>Navigation</h3>
        {user && (
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-role badge badge-primary">{user.role}</div>
          </div>
        )}
      </div>
      
      <nav className="sidebar-nav">
        {getMenuItems().map((item) => (
          <Link key={item.path} to={item.path} className={isActive(item.path)}>
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;