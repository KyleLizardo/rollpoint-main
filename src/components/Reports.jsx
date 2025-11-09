import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Building2, 
  TrendingUp,
  Calendar,
  Printer,
  Clock,
  BarChart3,
  UserMinus,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Reports.css';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';

const Reports = ({ setActiveTab }) => {
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [selectedTimeframe, setSelectedTimeframe] = useState('week');
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [selectedPlatoonId, setSelectedPlatoonId] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState('');
  const [currentUserSchoolId, setCurrentUserSchoolId] = useState(null);
  
  // Data States
  const [reportData, setReportData] = useState(null);
  const [platoons, setPlatoons] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [schools, setSchools] = useState([]);

  // Initial load - fetch all data and current user
  useEffect(() => {
    const initializeData = async () => {
      setLoading(true);
      await fetchCurrentUser();
      await fetchEntities();
      // Report data will be fetched in the next effect after entities are loaded
    };
    initializeData();
  }, []);

  // Fetch report data whenever filters change
  useEffect(() => {
    if (schools.length > 0) {
      fetchReportData();
    }
  }, [selectedSchoolId, selectedCompanyId, selectedPlatoonId, selectedTimeframe, schools]);

  // When school selection changes, reset downstream filters
  useEffect(() => {
    setSelectedCompanyId('');
    setSelectedPlatoonId('');
  }, [selectedSchoolId]);

  // When company selection changes, reset platoon filter
  useEffect(() => {
    setSelectedPlatoonId('');
  }, [selectedCompanyId]);

  const fetchCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: userData } = await supabase
          .from('users')
          .select('role, school_id')
          .eq('id', user.id)
          .single();
        if (userData) {
          setCurrentUserRole(userData.role);
          setCurrentUserSchoolId(userData.school_id);
          // If not Super Admin, lock to user's school
          if (userData.role !== 'Super Admin') {
            setSelectedSchoolId(String(userData.school_id));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching current user:', err);
    }
  };

  const fetchEntities = async () => {
    try {
      const { data: platoonsData } = await supabase.from('platoons').select('id, name, company_id');
      const { data: companiesData } = await supabase.from('companies').select('id, name, school_id');
      const { data: schoolsData } = await supabase.from('schools').select('id, name');

      setPlatoons(platoonsData || []);
      setCompanies(companiesData || []);
      setSchools(schoolsData || []);
    } catch (error) {
      console.error('Error fetching entities:', error);
    }
  };

  const getDateRange = () => {
    const endDate = new Date();
    let startDate;
    
    switch (selectedTimeframe) {
      case 'week':
        startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'semester':
        startDate = new Date(endDate.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    }
    
    return { startDate, endDate };
  };

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const { startDate, endDate } = getDateRange();
      
      const { data: usersData } = await supabase.rpc('get_users_with_details');
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('id, status, created_at, user_id, entry_method')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      let filteredStudents = [];
      let filteredAttendance = [];
      const allStudents = usersData?.filter(u => u.role === 'Student') || [];

      // Filter based on selections (or include all if empty)
      if (selectedPlatoonId) {
        filteredStudents = allStudents.filter(u => String(u.platoon_id) === String(selectedPlatoonId));
      } else if (selectedCompanyId) {
        filteredStudents = allStudents.filter(u => String(u.company_id) === String(selectedCompanyId));
      } else if (selectedSchoolId) {
        filteredStudents = allStudents.filter(u => String(u.school_id) === String(selectedSchoolId));
      } else {
        filteredStudents = allStudents;
      }

      filteredAttendance = attendanceData?.filter(a => filteredStudents.some(s => s.id === a.user_id)) || [];

      const totalRecords = filteredAttendance.length;
      const presentCount = filteredAttendance.filter(r => r.status === 'present').length;
      const lateCount = filteredAttendance.filter(r => r.status === 'late').length;
      const absentCount = totalRecords - presentCount - lateCount;
      const attendanceRate = totalRecords > 0 ? Math.round(((presentCount + lateCount) / totalRecords) * 100) : 0;

      const uniqueDates = filteredAttendance.length > 0
        ? [...new Set(filteredAttendance.map(r => r.created_at.split('T')[0]))].length
        : 0;

      const trends = calculateTrends(filteredAttendance);
      const performers = calculatePerformers(filteredStudents, filteredAttendance);
      const atRisk = calculateAtRisk(filteredStudents, filteredAttendance);
      const demographics = calculateDemographics(filteredStudents);
      const timeData = calculateTimeAnalysis(filteredAttendance);

      setReportData({
        totalStudents: filteredStudents.length,
        totalRecords,
        presentCount,
        lateCount,
        absentCount,
        attendanceRate,
        uniqueDates,
        trends,
        performers,
        atRisk,
        demographics,
        timeData,
        students: filteredStudents
      });
    } catch (error) {
      console.error('Error fetching report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTrends = (attendanceData) => {
    if (!attendanceData || attendanceData.length === 0) return [];

    const dailyData = {};
    
    attendanceData.forEach(record => {
      const date = new Date(record.created_at).toLocaleDateString();
      
      if (!dailyData[date]) {
        dailyData[date] = { present: 0, late: 0, absent: 0 };
      }
      
      dailyData[date][record.status] = (dailyData[date][record.status] || 0) + 1;
    });

    return Object.entries(dailyData)
      .map(([date, data]) => {
        const total = data.present + data.late + data.absent;
        return {
          date,
          attendance_rate: total > 0 ? Math.round(((data.present + data.late) / total) * 100) : 0,
          present: data.present,
          late: data.late,
          absent: data.absent
        };
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  };

  const calculatePerformers = (students, attendanceData) => {
    if (!students || !attendanceData) return { top: [], bottom: [] };

    const studentStats = {};

    students.forEach(student => {
      const records = attendanceData.filter(r => r.user_id === student.id);
      const present = records.filter(r => r.status === 'present').length;
      const late = records.filter(r => r.status === 'late').length;
      const total = records.length;

      studentStats[student.id] = {
        name: `${student.firstname} ${student.lastname}`,
        school: getSchoolName(student.school_id),
        company: getCompanyName(student.company_id),
        platoon: getPlatoonName(student.platoon_id),
        attendance_rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
        present,
        late,
        absent: total - present - late,
        total
      };
    });

    const sorted = Object.entries(studentStats)
      .map(([id, stats]) => ({ id, ...stats }))
      .sort((a, b) => b.attendance_rate - a.attendance_rate);

    return {
      top: sorted.slice(0, 5),
      bottom: sorted.slice(-5).reverse()
    };
  };

  const getSchoolName = (schoolId) => {
    const sch = schools.find(s => String(s.id) === String(schoolId));
    return sch?.name || 'N/A';
  };

  const calculateAtRisk = (students, attendanceData) => {
    if (!students || !attendanceData) return [];

    const riskStudents = [];

    students.forEach(student => {
      const studentAttendance = attendanceData.filter(a => a.user_id === student.id);
      const recentAttendance = studentAttendance
        .filter(a => new Date(a.created_at) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));

      const totalRecent = recentAttendance.length;
      const absentRecent = recentAttendance.filter(a => a.status === 'absent').length;
      const lateRecent = recentAttendance.filter(a => a.status === 'late').length;

      const absentRate = totalRecent > 0 ? (absentRecent / totalRecent) * 100 : 0;
      const lateRate = totalRecent > 0 ? (lateRecent / totalRecent) * 100 : 0;
      
      let riskScore = 0;
      let riskFactors = [];

      if (absentRate > 30) {
        riskScore += 3;
        riskFactors.push('High absence rate');
      }
      if (lateRate > 50) {
        riskScore += 2;
        riskFactors.push('Frequent tardiness');
      }
      if (totalRecent === 0) {
        riskScore += 4;
        riskFactors.push('No recent attendance');
      }

      if (riskScore > 2) {
        riskStudents.push({
          name: `${student.firstname} ${student.lastname}`,
          company: student.companies?.name || 'N/A',
          platoon: student.platoons?.name || 'N/A',
          riskScore,
          riskFactors,
          absentRate: Math.round(absentRate),
          lateRate: Math.round(lateRate)
        });
      }
    });

    return riskStudents.sort((a, b) => b.riskScore - a.riskScore).slice(0, 10);
  };

  const calculateDemographics = (students) => {
    if (!students) return { byGender: {}, byAge: {}, byRegion: {} };

    const demographics = {
      byGender: {},
      byAge: {},
      byRegion: {}
    };

    students.forEach(student => {
      if (student.sex) {
        demographics.byGender[student.sex] = (demographics.byGender[student.sex] || 0) + 1;
      }

      if (student.birthdate) {
        const age = Math.floor((new Date() - new Date(student.birthdate)) / (365.25 * 24 * 60 * 60 * 1000));
        const ageGroup = age < 20 ? 'Under 20' : age < 25 ? '20-24' : age < 30 ? '25-29' : '30+';
        demographics.byAge[ageGroup] = (demographics.byAge[ageGroup] || 0) + 1;
      }

      if (student.addresses?.region) {
        demographics.byRegion[student.addresses.region] = (demographics.byRegion[student.addresses.region] || 0) + 1;
      }
    });

    return demographics;
  };

  const calculateTimeAnalysis = (attendanceData) => {
    if (!attendanceData) return { hourly: {}, daily: {}, peakHour: 8, peakDay: 1 };

    const hourlyData = {};
    const dailyData = {};

    attendanceData.forEach(record => {
      const date = new Date(record.created_at);
      const hour = date.getHours();
      const weekday = date.getDay();

      hourlyData[hour] = (hourlyData[hour] || 0) + 1;
      dailyData[weekday] = (dailyData[weekday] || 0) + 1;
    });

    const peakHour = Object.entries(hourlyData).length > 0
      ? Object.entries(hourlyData).reduce((a, b) => a[1] > b[1] ? a : b)[0]
      : 8;

    const peakDay = Object.entries(dailyData).length > 0
      ? Object.entries(dailyData).reduce((a, b) => a[1] > b[1] ? a : b)[0]
      : 1;

    return {
      hourly: hourlyData,
      daily: dailyData,
      peakHour: parseInt(peakHour),
      peakDay: parseInt(peakDay)
    };
  };

  const getDayName = (dayNumber) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayNumber] || 'Monday';
  };

  const getCompanyName = (companyId) => {
    const comp = companies.find(c => String(c.id) === String(companyId));
    return comp?.name || 'N/A';
  };

  const getPlatoonName = (platoonId) => {
    const pl = platoons.find(p => String(p.id) === String(platoonId));
    return pl?.name || 'N/A';
  };

  const generatePDFReport = () => {
    if (!reportData) return;

    const printWindow = window.open('', '_blank');
    const { startDate, endDate } = getDateRange();
    
    let reportTitle = 'Overall Report';
    let entityType = 'System';

    if (selectedPlatoonId) {
      const platoon = platoons.find(p => String(p.id) === String(selectedPlatoonId));
      reportTitle = `Platoon Report - ${platoon?.name || 'Selected Platoon'}`;
      entityType = 'Platoon';
    } else if (selectedCompanyId) {
      const company = companies.find(c => String(c.id) === String(selectedCompanyId));
      reportTitle = `Company Report - ${company?.name || 'Selected Company'}`;
      entityType = 'Company';
    } else if (selectedSchoolId) {
      const school = schools.find(s => String(s.id) === String(selectedSchoolId));
      reportTitle = `School Report - ${school?.name || 'Selected School'}`;
      entityType = 'School';
    } else {
      reportTitle = 'Overall System Report - All Schools';
      entityType = 'System';
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${entityType} Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
          .header { text-align: center; border-bottom: 2px solid #059669; padding-bottom: 20px; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #059669; }
          .report-info { background: #f8fafc; padding: 15px; border-radius: 8px; margin-bottom: 30px; }
          .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
          .stat-card { background: white; border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; text-align: center; }
          .stat-value { font-size: 28px; font-weight: bold; color: #059669; }
          .stat-title { font-size: 14px; color: #6b7280; margin-top: 5px; }
          .section { margin-bottom: 30px; }
          .section-title { font-size: 20px; font-weight: bold; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 10px; margin-bottom: 20px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #e5e7eb; padding: 12px; text-align: left; }
          .table th { background: #f9fafb; font-weight: bold; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">RollPoint QR Attendance System</div>
          <h2>${reportTitle}</h2>
          <p>Generated on: ${new Date().toLocaleString()}</p>
        </div>

        <div class="report-info">
          <strong>Report Period:</strong> ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}<br>
          <strong>Timeframe:</strong> ${selectedTimeframe.toUpperCase()}<br>
          <strong>Entity Type:</strong> ${entityType}<br>
          <strong>Total Students:</strong> ${reportData.totalStudents}<br>
          <strong>Total Records:</strong> ${reportData.totalRecords}
        </div>

        <div class="section">
          <div class="section-title">Overall Statistics</div>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-value">${reportData.totalStudents}</div>
              <div class="stat-title">Total Students</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${reportData.attendanceRate}%</div>
              <div class="stat-title">Attendance Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${reportData.uniqueDates}</div>
              <div class="stat-title">Total Classes</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Attendance Breakdown</div>
          <table class="table">
            <tr>
              <th>Status</th>
              <th>Count</th>
              <th>Percentage</th>
            </tr>
            <tr>
              <td>Present</td>
              <td>${reportData.presentCount}</td>
              <td>${reportData.totalRecords > 0 ? ((reportData.presentCount / reportData.totalRecords) * 100).toFixed(1) : 0}%</td>
            </tr>
            <tr>
              <td>Late</td>
              <td>${reportData.lateCount}</td>
              <td>${reportData.totalRecords > 0 ? ((reportData.lateCount / reportData.totalRecords) * 100).toFixed(1) : 0}%</td>
            </tr>
            <tr>
              <td>Absent</td>
              <td>${reportData.absentCount}</td>
              <td>${reportData.totalRecords > 0 ? ((reportData.absentCount / reportData.totalRecords) * 100).toFixed(1) : 0}%</td>
            </tr>
          </table>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 1000);
          }
        </script>
      </body>
      </html>
    `;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  if (loading && !reportData) {
    return (
      <div className="loading-container">
        <p>Loading report data...</p>
      </div>
    );
  }

  // Filter options based on current selections
  const filteredCompanies = selectedSchoolId
    ? companies.filter(c => String(c.school_id) === String(selectedSchoolId))
    : companies;

  const filteredPlatoons = selectedCompanyId
    ? platoons.filter(p => String(p.company_id) === String(selectedCompanyId))
    : platoons;

  return (
    <div className="reports-container">
      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label className="filter-label">School</label>
          <select
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
            className="filter-select"
            disabled={currentUserRole !== '' && currentUserRole !== 'Super Admin'}
          >
            <option value="">All Schools</option>
            {schools.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Company</label>
          <select
            value={selectedCompanyId}
            onChange={(e) => setSelectedCompanyId(e.target.value)}
            className="filter-select"
            disabled={!selectedSchoolId}
          >
            <option value="">All Companies</option>
            {filteredCompanies.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Platoon</label>
          <select
            value={selectedPlatoonId}
            onChange={(e) => setSelectedPlatoonId(e.target.value)}
            className="filter-select"
            disabled={!selectedCompanyId}
          >
            <option value="">All Platoons</option>
            {filteredPlatoons.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Timeframe</label>
          <div className="timeframe-buttons">
            {['week', 'month', 'semester'].map(timeframe => (
              <button
                key={timeframe}
                onClick={() => setSelectedTimeframe(timeframe)}
                className={`timeframe-btn ${selectedTimeframe === timeframe ? 'active' : ''}`}
              >
                {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-actions">
          <button
            onClick={generatePDFReport}
            className="export-pdf-btn"
            title="Print/PDF"
          >
            <Printer className="icon-sm" />
            Print/PDF
          </button>
        </div>
      </div>

      {/* Report Content */}
      {loading ? (
        <div className="loading-container">
          <p>Loading report data...</p>
        </div>
      ) : reportData ? (
        <div className="report-content">
          {/* Stats Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card-header">
                <div>
                  <p className="stat-card-title">Total Students</p>
                  <p className="stat-card-value">{reportData.totalStudents}</p>
                </div>
                <div className="stat-card-icon green">
                  <Users className="icon-md" />
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <div>
                  <p className="stat-card-title">Attendance Rate</p>
                  <p className="stat-card-value">{reportData.attendanceRate}%</p>
                </div>
                <div className="stat-card-icon green">
                  <TrendingUp className="icon-md" />
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <div>
                  <p className="stat-card-title">Total Classes</p>
                  <p className="stat-card-value">{reportData.uniqueDates}</p>
                </div>
                <div className="stat-card-icon blue">
                  <Calendar className="icon-md" />
                </div>
              </div>
            </div>
          </div>

          {/* Attendance Status */}
          <div className="attendance-status-grid">
            <div className="status-card present">
              <div className="status-content">
                <div>
                  <p className="status-label">Present</p>
                  <p className="status-value">{reportData.presentCount}</p>
                </div>
                <UserCheck className="status-icon" />
              </div>
            </div>

            <div className="status-card late">
              <div className="status-content">
                <div>
                  <p className="status-label">Late</p>
                  <p className="status-value">{reportData.lateCount}</p>
                </div>
                <Clock className="status-icon" />
              </div>
            </div>

            <div className="status-card absent">
              <div className="status-content">
                <div>
                  <p className="status-label">Absent</p>
                  <p className="status-value">{reportData.absentCount}</p>
                </div>
                <UserMinus className="status-icon" />
              </div>
            </div>
          </div>

          {/* Charts and Analytics */}
          <div className="analytics-grid">
            {/* Attendance Trends */}
            {reportData.trends.length > 0 && (
              <div className="chart-card">
                <h3 className="card-title">Attendance Trends</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={reportData.trends}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="attendance_rate" stroke="#059669" name="Attendance Rate %" />
                    <Line type="monotone" dataKey="present" stroke="#16a34a" name="Present" />
                    <Line type="monotone" dataKey="late" stroke="#d97706" name="Late" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Demographics - Gender */}
            {reportData.demographics.byGender && Object.keys(reportData.demographics.byGender).length > 0 && (
              <div className="chart-card">
                <h3 className="card-title">Gender Distribution</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={Object.entries(reportData.demographics.byGender).map(([name, value]) => ({ name, value }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      dataKey="value"
                    >
                      {Object.entries(reportData.demographics.byGender).map(([gender], index) => (
                        <Cell key={`cell-${index}`} fill={gender === 'Male' ? '#3b82f6' : '#ec4899'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Demographics - Age */}
            {reportData.demographics.byAge && Object.keys(reportData.demographics.byAge).length > 0 && (
              <div className="chart-card">
                <h3 className="card-title">Age Distribution</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart
                    data={Object.entries(reportData.demographics.byAge)
                      .sort(([a], [b]) => {
                        const order = ['Under 20', '20-24', '25-29', '30+'];
                        return order.indexOf(a) - order.indexOf(b);
                      })
                      .map(([age, count]) => ({ age, count }))}
                  >
                    <XAxis dataKey="age" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#16a34a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Demographics - Region */}
            {reportData.demographics.byRegion && Object.keys(reportData.demographics.byRegion).length > 0 && (
              <div className="chart-card">
                <h3 className="card-title">Regional Distribution</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={Object.entries(reportData.demographics.byRegion)
                        .sort(([,a], [,b]) => b - a)
                        .slice(0, 5)
                        .map(([name, value]) => ({ name, value }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name.substring(0, 15)}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      dataKey="value"
                    >
                      {Object.entries(reportData.demographics.byRegion)
                        .sort(([,a], [,b]) => b - a)
                        .slice(0, 5)
                        .map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#f59e0b', '#16a34a', '#3b82f6', '#ec4899', '#8b5cf6'][index % 5]} />
                        ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Time Analysis */}
            {reportData.timeData.peakHour !== undefined && (
              <div className="chart-card">
                <h3 className="card-title">Time Insights</h3>
                <div className="insights-content">
                  <div className="insight-item peak-hour">
                    <div className="insight-header">
                      <Clock className="insight-icon" />
                      <span className="insight-label">Peak Check-in Hour</span>
                    </div>
                    <span className="insight-value">
                      {reportData.timeData.peakHour}:00 - {reportData.timeData.peakHour + 1}:00
                    </span>
                  </div>
                  
                  <div className="insight-item peak-day">
                    <div className="insight-header">
                      <BarChart3 className="insight-icon" />
                      <span className="insight-label">Most Active Day</span>
                    </div>
                    <span className="insight-value">
                      {getDayName(reportData.timeData.peakDay)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Top Performers */}
            {reportData.performers.top.length > 0 && (
              <div className="chart-card">
                <h3 className="card-title">Top Performers</h3>
                <div className="performers-list">
                  {reportData.performers.top.map((student, index) => (
                    <div key={student.id} className="performer-item">
                      <div className="performer-rank">{index + 1}</div>
                      <div className="performer-details">
                        <div className="performer-name">{student.name}</div>
                        <div className="performer-info">
                          {student.school} - {student.company} - {student.platoon}
                        </div>
                      </div>
                      <div className="performer-stats">
                        <div className="performer-rate">{student.attendance_rate}%</div>
                        <div className="performer-counts">
                          {student.present}P {student.late}L
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Performers */}
            {reportData.performers.bottom.length > 0 && (
              <div className="chart-card">
                <h3 className="card-title">Needs Improvement</h3>
                <div className="performers-list">
                  {reportData.performers.bottom.map((student, index) => (
                    <div key={student.id} className="performer-item needs-improvement">
                      <div className="performer-rank">{index + 1}</div>
                      <div className="performer-details">
                        <div className="performer-name">{student.name}</div>
                        <div className="performer-info">
                          {student.school} - {student.company} - {student.platoon}
                        </div>
                      </div>
                      <div className="performer-stats">
                        <div className="performer-rate low">{student.attendance_rate}%</div>
                        <div className="performer-counts">
                          {student.present}P {student.late}L {student.absent}A
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* At-Risk Students */}
            {reportData.atRisk.length > 0 && (
              <div className="chart-card">
                <h3 className="card-title risk-title">
                  <AlertTriangle className="risk-icon" />
                  At-Risk Students
                </h3>
                <div className="risk-list">
                  {reportData.atRisk.map((student, index) => (
                    <div 
                      key={index} 
                      className={`risk-item ${student.riskScore >= 4 ? 'risk-high' : 'risk-medium'}`}
                    >
                      <div className="risk-content">
                        <div className="risk-details">
                          <div className="risk-name">{student.name}</div>
                          <div className="risk-info">{student.company} - {student.platoon}</div>
                          <div className="risk-factors">{student.riskFactors.join(', ')}</div>
                        </div>
                        <div className="risk-score">
                          {student.riskScore}/5
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="loading-container">
          <p>No data available</p>
        </div>
      )}
    </div>
  );
};

export default Reports;