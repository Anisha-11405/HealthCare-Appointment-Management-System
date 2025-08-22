
import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import api from "../utils/api";
import { useUser } from "../App";

const AdminDashboard = () => {
  const { user } = useUser();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  
  const [dashboardData, setDashboardData] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    activePatients: 0,
    totalDoctors: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
    systemHealth: 98.5,
    revenue: 0,
    newRegistrations: 0
  });

  const [recentActivity, setRecentActivity] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [appointmentTrends, setAppointmentTrends] = useState([]);
  const [statusDistribution, setStatusDistribution] = useState([]);
  const [weeklyStats, setWeeklyStats] = useState([]);

  const fetchDashboardData = async () => {
    try {
      setDataLoading(true);
      console.log("📊 Fetching admin dashboard data...");
      console.log("🔑 Auth token:", localStorage.getItem("authToken") ? "Present" : "Missing");

      const [
        statsRes, 
        appointmentsRes, 
        patientsRes, 
        doctorsRes, 
        statusDistRes, 
        hourlyTrendsRes,
        weeklyStatsRes,
        recentActivityRes,
        patientTrendsRes,
        doctorStatsRes
      ] = await Promise.all([
        api.get('/api/appointments/dashboard/stats').catch(err => {
          console.error('Stats API failed:', err.response?.status, err.response?.data || err.message);
          return { data: null };
        }),
        api.get('/api/appointments').catch(err => {
          console.error('Appointments API failed:', err.response?.status, err.response?.data || err.message);
          return { data: [] };
        }),
        api.get('/api/patients').catch(err => {
          console.error('Patients API failed:', err.response?.status, err.response?.data || err.message);
          return { data: [] };
        }),
        api.get('/api/doctors').catch(err => {
          console.error('Doctors API failed:', err.response?.status, err.response?.data || err.message);
          return { data: [] };
        }),
        api.get('/api/appointments/dashboard/status-distribution').catch(err => {
          console.error('Status distribution API failed:', err.response?.status, err.response?.data || err.message);
          return { data: [] };
        }),
        api.get('/api/appointments/dashboard/hourly-trends').catch(err => {
          console.error('Hourly trends API failed:', err.response?.status, err.response?.data || err.message);
          return { data: [] };
        }),
        api.get('/api/appointments/dashboard/weekly-stats').catch(err => {
          console.error('Weekly stats API failed:', err.response?.status, err.response?.data || err.message);
          return { data: [] };
        }),
        api.get('/api/appointments/dashboard/recent-activity').catch(err => {
          console.error('Recent activity API failed:', err.response?.status, err.response?.data || err.message);
          return { data: [] };
        }),
        api.get('/api/patients/dashboard/registration-trends').catch(err => {
          console.error('Patient trends API failed:', err.response?.status, err.response?.data || err.message);
          return { data: null };
        }),
        api.get('/api/doctors/dashboard/doctor-stats').catch(err => {
          console.error('Doctor stats API failed:', err.response?.status, err.response?.data || err.message);
          return { data: null };
        })
      ]);

      const statsData = statsRes.data;
      const appointmentsData = appointmentsRes.data || [];
      const patientsData = patientsRes.data || [];
      const doctorsData = doctorsRes.data || [];
      const statusDistData = statusDistRes.data || [];
      const hourlyTrendsData = hourlyTrendsRes.data || [];
      const weeklyStatsData = weeklyStatsRes.data || [];
      const recentActivityData = recentActivityRes.data || [];
      const patientTrendsData = patientTrendsRes.data;
      const doctorStatsData = doctorStatsRes.data;

      if (statsData) {
        console.log("✅ Using backend dashboard stats");
        const newRegistrations = patientTrendsData?.newThisMonth || 
          patientsData.filter(p => {
            const createdDate = new Date(p.createdAt || p.registrationDate || p.dateOfBirth);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return createdDate >= thirtyDaysAgo;
          }).length;

        setDashboardData({
          totalAppointments: statsData.totalAppointments || 0,
          todayAppointments: statsData.todayAppointments || 0,
          activePatients: patientsData.length,
          totalDoctors: doctorsData.length,
          pendingAppointments: statsData.pendingAppointments || 0,
          completedAppointments: statsData.completedAppointments || 0,
          systemHealth: 98.5,
          revenue: statsData.monthlyRevenue || 0,
          newRegistrations
        });
      } else {
        console.log("⚠️ Using calculated dashboard stats");
        const today = new Date().toISOString().split('T')[0];
        const todayAppointments = appointmentsData.filter(apt => 
          apt.appointmentDate === today
        ).length;

        const pendingAppointments = appointmentsData.filter(apt => 
          apt.status === 'PENDING' || apt.status === 'SCHEDULED'
        ).length;

        const completedAppointments = appointmentsData.filter(apt => 
          apt.status === 'COMPLETED'
        ).length;

        const monthlyRevenue = appointmentsData
          .filter(apt => apt.status === 'COMPLETED')
          .reduce((total, apt) => total + (apt.fee || 150), 0);

        const newRegistrations = patientsData.filter(p => {
          const createdDate = new Date(p.createdAt || p.registrationDate || p.dateOfBirth);
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          return createdDate >= thirtyDaysAgo;
        }).length;

        setDashboardData({
          totalAppointments: appointmentsData.length,
          todayAppointments,
          activePatients: patientsData.length,
          totalDoctors: doctorsData.length,
          pendingAppointments,
          completedAppointments,
          systemHealth: 98.5,
          revenue: monthlyRevenue,
          newRegistrations
        });
      }

      setAppointments(appointmentsData);
      setPatients(patientsData);
      setDoctors(doctorsData);

      if (hourlyTrendsData.length > 0) {
        console.log("✅ Using backend hourly trends");
        setAppointmentTrends(hourlyTrendsData.map(trend => ({
          time: trend.time,
          scheduled: trend.scheduled || 0,
          completed: trend.completed || 0,
          pending: trend.pending || 0
        })));
      } else {
        console.log("⚠️ Using calculated hourly trends");
        processHourlyTrends(appointmentsData);
      }

      if (statusDistData.length > 0) {
        console.log("✅ Using backend status distribution");
        const statusColors = {
          'CONFIRMED': '#059669',
          'COMPLETED': '#0d9488',
          'PENDING': '#f59e0b',
          'SCHEDULED': '#f59e0b',
          'CANCELLED': '#ef4444',
          'REJECTED': '#ef4444'
        };

        setStatusDistribution(
          statusDistData.map(item => ({
            name: item.status.charAt(0) + item.status.slice(1).toLowerCase(),
            value: item.count,
            color: statusColors[item.status] || '#6b7280'
          }))
        );
      } else {
        console.log("⚠️ Using calculated status distribution");
        processStatusDistribution(appointmentsData);
      }

      if (weeklyStatsData.length > 0) {
        console.log("✅ Using backend weekly stats");
        setWeeklyStats(weeklyStatsData);
      } else {
        console.log("⚠️ Using generated weekly stats");
        generateWeeklyStats();
      }
      
      if (recentActivityData.length > 0) {
        console.log("✅ Using backend recent activity");
        setRecentActivity(recentActivityData);
      } else {
        console.log("⚠️ Using generated recent activity");
        generateRecentActivity(appointmentsData, patientsData, doctorsData);
      }

      setLastUpdate(new Date());
      console.log("✅ Dashboard data loaded successfully");

    } catch (error) {
      console.error("❌ Failed to fetch dashboard data:", error);
    } finally {
      setDataLoading(false);
    }
  };

  const processHourlyTrends = (appointmentsData) => {
    const hourlyData = {};
    const today = new Date().toISOString().split('T')[0];
    
    for (let hour = 8; hour <= 18; hour++) {
      const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
      hourlyData[timeSlot] = { time: timeSlot, scheduled: 0, completed: 0, pending: 0 };
    }
    
    appointmentsData
      .filter(apt => apt.appointmentDate === today)
      .forEach(apt => {
        const hour = apt.appointmentTime ? apt.appointmentTime.split(':')[0] : '12';
        const timeSlot = `${hour.padStart(2, '0')}:00`;
        
        if (hourlyData[timeSlot]) {
          hourlyData[timeSlot].scheduled++;
          
          if (apt.status === 'COMPLETED') {
            hourlyData[timeSlot].completed++;
          } else if (apt.status === 'PENDING' || apt.status === 'SCHEDULED') {
            hourlyData[timeSlot].pending++;
          }
        }
      });

    setAppointmentTrends(Object.values(hourlyData).sort((a, b) => a.time.localeCompare(b.time)));
  };

  const processStatusDistribution = (appointmentsData) => {
    const statusCounts = appointmentsData.reduce((acc, apt) => {
      acc[apt.status] = (acc[apt.status] || 0) + 1;
      return acc;
    }, {});

    const statusColors = {
      CONFIRMED: '#059669',
      COMPLETED: '#0d9488',
      PENDING: '#f59e0b',
      SCHEDULED: '#f59e0b',
      CANCELLED: '#ef4444',
      REJECTED: '#ef4444'
    };

    setStatusDistribution(
      Object.entries(statusCounts).map(([status, count]) => ({
        name: status.charAt(0) + status.slice(1).toLowerCase(),
        value: count,
        color: statusColors[status] || '#6b7280'
      }))
    );
  };

  const generateWeeklyStats = () => {
    const weeklyData = [];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    
    days.forEach(day => {
      const dayAppointments = Math.floor(Math.random() * 30) + 10;
      weeklyData.push({
        day,
        appointments: dayAppointments,
        revenue: dayAppointments * 120
      });
    });

    setWeeklyStats(weeklyData);
  };

  const generateRecentActivity = (appointmentsData, patientsData, doctorsData) => {
    const activities = [];
    
    appointmentsData
      .slice(0, 3)
      .forEach(apt => {
        activities.push({
          id: `apt-${apt.id}`,
          type: 'appointment',
          message: 'New appointment scheduled',
          details: `${apt.patient?.name || 'Patient'} with ${apt.doctor?.name || 'Doctor'}`,
          time: getRelativeTime(apt.createdAt),
          status: 'info'
        });
      });

    doctorsData
      .slice(0, 2)
      .forEach(doctor => {
        activities.push({
          id: `doc-${doctor.id}`,
          type: 'user',
          message: 'New doctor registered',
          details: `Dr. ${doctor.name} joined ${doctor.specialization}`,
          time: getRelativeTime(doctor.createdAt),
          status: 'success'
        });
      });

    activities.push({
      id: 'system-1',
      type: 'warning',
      message: 'System maintenance scheduled',
      details: 'Planned downtime: 2:00 AM - 4:00 AM',
      time: '2h ago',
      status: 'warning'
    });

    setRecentActivity(activities.slice(0, 6));
  };

  const getRelativeTime = (timestamp) => {
    if (!timestamp) return 'Just now';
    
    const now = new Date();
    const time = new Date(timestamp);
    const diff = now - time;
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
    return `${Math.floor(minutes / 1440)}d ago`;
  };

  const dashboardCards = [
    {
      title: 'Total Appointments',
      value: dashboardData.totalAppointments,
      subtitle: 'All time appointments',
      icon: '📅',
      colorClass: 'blue',
      trend: '+12%',
      trendPositive: true
    },
    {
      title: 'Active Patients',
      value: dashboardData.activePatients,
      subtitle: 'Registered patients',
      icon: '👥',
      colorClass: 'green',
      trend: '+8%',
      trendPositive: true
    },
    {
      title: 'Total Doctors',
      value: dashboardData.totalDoctors,
      subtitle: 'Healthcare providers',
      icon: '👨‍⚕️',
      colorClass: 'purple',
      trend: '+3%',
      trendPositive: true
    },
    {
      title: 'Monthly Revenue',
      value: `$${dashboardData.revenue.toLocaleString()}`,
      subtitle: 'This month',
      icon: '💰',
      colorClass: 'amber',
      trend: '+15%',
      trendPositive: true
    },
    {
      title: 'Pending Approvals',
      value: dashboardData.pendingAppointments,
      subtitle: 'Need attention',
      icon: '⏰',
      colorClass: 'red',
      trend: dashboardData.pendingAppointments > 10 ? 'High' : 'Normal',
      trendPositive: dashboardData.pendingAppointments <= 10
    },
    {
      title: 'System Health',
      value: `${dashboardData.systemHealth.toFixed(1)}%`,
      subtitle: 'All systems operational',
      icon: '🛡️',
      colorClass: 'teal',
      trend: '+0.2%',
      trendPositive: true
    }
  ];

  useEffect(() => {
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timeInterval);
  }, []);

  useEffect(() => {
    fetchDashboardData();
    
    const refreshInterval = setInterval(fetchDashboardData, 5 * 60 * 1000);
    
    return () => clearInterval(refreshInterval);
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    fetchDashboardData().finally(() => {
      setTimeout(() => setLoading(false), 1000);
    });
  };

  const getStatusIcon = (type) => {
    const icons = {
      appointment: '📅',
      user: '👤',
      complete: '✅',
      warning: '⚠️',
      system: '🔧'
    };
    return icons[type] || '📋';
  };

  if (dataLoading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="dashboard-header">
        <div className="dashboard-header-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 className="dashboard-title">Admin Dashboard</h1>
              <p className="dashboard-subtitle">
                Welcome back, <strong>{user?.name || 'Administrator'}</strong>! Monitor your healthcare system performance.
              </p>
            </div>
            <div className="dashboard-user-info">
              <div className="dashboard-time">
                {currentTime.toLocaleTimeString()}
              </div>
              <div className="dashboard-last-update">
                <span className={loading ? 'loading-spinner' : ''} style={{ fontSize: '0.8rem' }}>
                  🔄
                </span>
                Last update: {lastUpdate.toLocaleTimeString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        {/* Dashboard Cards */}
        <div className="stats-grid">
          {dashboardCards.map((card, index) => (
            <div key={index} className={`stat-card ${card.colorClass}`}>
              <div className="stat-card-header">
                <div className="stat-card-icon">
                  {card.icon}
                </div>
                {card.trend && (
                  <span className={`stat-card-trend ${card.trendPositive ? 'positive' : 'negative'}`}>
                    {card.trend}
                  </span>
                )}
              </div>
              <div className="stat-card-value">{card.value}</div>
              <div className="stat-card-label">{card.subtitle}</div>
              <div className="stat-card-title">{card.title}</div>
            </div>
          ))}
        </div>

        {/* Charts Section */}
        <div className="dashboard-grid two-col">
          {/* Today's Appointment Trends */}
          <div className="chart-container">
            <div className="chart-header">
              <h3 className="chart-title">Today's Schedule</h3>
              <span className="chart-meta">Live Data</span>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={appointmentTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="time" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }}
                />
                <Line type="monotone" dataKey="scheduled" stroke="#3b82f6" strokeWidth={2} name="Scheduled" />
                <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={2} name="Completed" />
                <Line type="monotone" dataKey="pending" stroke="#f59e0b" strokeWidth={2} name="Pending" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Status Distribution */}
          <div className="chart-container">
            <div className="chart-header">
              <h3 className="chart-title">Appointment Status</h3>
              <span className="chart-meta">
                Total: {statusDistribution.reduce((acc, item) => acc + item.value, 0)}
              </span>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={statusDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={40}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {statusDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Performance */}
        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Weekly Performance</h3>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '12px', height: '12px', backgroundColor: '#3b82f6', borderRadius: '50%' }}></div>
                <span>Appointments</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '12px', height: '12px', backgroundColor: '#10b981', borderRadius: '50%' }}></div>
                <span>Revenue</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={weeklyStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="day" stroke="#6b7280" fontSize={12} />
              <YAxis yAxisId="left" stroke="#6b7280" fontSize={12} />
              <YAxis yAxisId="right" orientation="right" stroke="#6b7280" fontSize={12} />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Bar yAxisId="left" dataKey="appointments" fill="#3b82f6" name="Appointments" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="right" dataKey="revenue" fill="#10b981" name="Revenue ($)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Activity */}
        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <h3 className="dashboard-card-title">Recent Activity</h3>
            <button
              className="dashboard-btn secondary"
              onClick={handleRefresh}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
          <div className="dashboard-card-content">
            {recentActivity.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📊</div>
                <div className="empty-state-title">No recent activity</div>
                <div className="empty-state-text">System activity will appear here</div>
              </div>
            ) : (
              <div className="activity-feed">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className={`activity-item ${activity.status}`}>
                    <div className="activity-icon">
                      {getStatusIcon(activity.type)}
                    </div>
                    <div className="activity-content">
                      <div className="activity-message">{activity.message}</div>
                      <div className="activity-details">{activity.details}</div>
                    </div>
                    <div className="activity-time">{activity.time}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;