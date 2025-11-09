import React, { useEffect, useState } from 'react';
import { 
  TrendingUp,
  Calendar,
  Clock,
  BarChart3,
  Printer,
  Filter,
  UserCheck,
  User,
  Award,
  Activity
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Reports.css';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';

const StudentReports = () => {
  const [loading, setLoading] = useState(false);
  
  // Filter States
  const [selectedTimeframe, setSelectedTimeframe] = useState('week');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [selectedPlatoonId, setSelectedPlatoonId] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState('');
  const [currentUserSchoolId, setCurrentUserSchoolId] = useState(null);
  
  // Data States
  const [students, setStudents] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [schools, setSchools] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [platoons, setPlatoons] = useState([]);

  useEffect(() => {
    const initializeData = async () => {
      setLoading(true);
      await fetchCurrentUser();
      await fetchEntities();
    };
    initializeData();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [selectedSchoolId, selectedCompanyId, selectedPlatoonId]);

  useEffect(() => {
    if (selectedStudent) {
      fetchReportData();
    }
  }, [selectedStudent, selectedTimeframe]);

  // When school selection changes, reset downstream filters
  useEffect(() => {
    setSelectedCompanyId('');
    setSelectedPlatoonId('');
    setSelectedStudent(null);
  }, [selectedSchoolId]);

  // When company selection changes, reset platoon filter
  useEffect(() => {
    setSelectedPlatoonId('');
    setSelectedStudent(null);
  }, [selectedCompanyId]);

  // When platoon selection changes, reset student
  useEffect(() => {
    setSelectedStudent(null);
  }, [selectedPlatoonId]);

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
          if (userData.role !== 'Super Admin') {
            setSelectedSchoolId(String(userData.school_id));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching current user:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEntities = async () => {
    try {
      const { data: schoolsData } = await supabase.from('schools').select('id, name');
      const { data: companiesData } = await supabase.from('companies').select('id, name, school_id');
      const { data: platoonsData } = await supabase.from('platoons').select('id, name, company_id');

      setSchools(schoolsData || []);
      setCompanies(companiesData || []);
      setPlatoons(platoonsData || []);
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

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data: usersData, error } = await supabase
        .from('users')
        .select(`
          id,
          firstname,
          middlename, 
          lastname,
          extensionname,
          email,
          role,
          rank_id,
          company_id,
          platoon_id,
          school_id,
          student_id,
          birthdate,
          sex,
          address_id,
          status,
          is_configured,
          companies:company_id (name),
          platoons:platoon_id (name),
          schools:school_id (name),
          ranks:rank_id (name),
          addresses:address_id (*)
        `)
        .eq('role', 'Student');

      if (error) throw error;

      let studentsList = usersData || [];

      // Filter based on selections
      if (selectedPlatoonId) {
        studentsList = studentsList.filter(s => String(s.platoon_id) === String(selectedPlatoonId));
      } else if (selectedCompanyId) {
        studentsList = studentsList.filter(s => String(s.company_id) === String(selectedCompanyId));
      } else if (selectedSchoolId) {
        studentsList = studentsList.filter(s => String(s.school_id) === String(selectedSchoolId));
      }

      setStudents(studentsList);
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const { startDate, endDate } = getDateRange();
      
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('id, status, created_at, user_id, entry_method')
        .eq('user_id', selectedStudent.id)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      const totalRecords = attendanceData?.length || 0;
      const presentCount = attendanceData?.filter(r => r.status === 'present').length || 0;
      const lateCount = attendanceData?.filter(r => r.status === 'late').length || 0;
      const absentCount = totalRecords - presentCount - lateCount;
      const attendanceRate = totalRecords > 0 ? Math.round(((presentCount + lateCount) / totalRecords) * 100) : 0;

      const uniqueDates = attendanceData && attendanceData.length > 0
        ? [...new Set(attendanceData.map(r => r.created_at.split('T')[0]))].length
        : 0;

      const trends = calculateTrends(attendanceData || []);
      const timeData = calculateTimeAnalysis(attendanceData || []);
      const statusBreakdown = calculateStatusBreakdown(attendanceData || []);
      const consistency = calculateConsistency(attendanceData || []);

      setReportData({
        totalRecords,
        presentCount,
        lateCount,
        absentCount,
        attendanceRate,
        uniqueDates,
        trends,
        timeData,
        statusBreakdown,
        consistency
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

  const calculateTimeAnalysis = (attendanceData) => {
    if (!attendanceData || attendanceData.length === 0) return { hourly: {}, daily: {}, peakHour: 8, peakDay: 1 };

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

  const calculateStatusBreakdown = (attendanceData) => {
    if (!attendanceData || attendanceData.length === 0) return [];

    const statusCount = {
      present: attendanceData.filter(r => r.status === 'present').length,
      late: attendanceData.filter(r => r.status === 'late').length,
      absent: attendanceData.length - attendanceData.filter(r => r.status === 'present' || r.status === 'late').length
    };

    return [
      { name: 'Present', value: statusCount.present, color: '#16a34a' },
      { name: 'Late', value: statusCount.late, color: '#d97706' },
      { name: 'Absent', value: statusCount.absent, color: '#dc2626' }
    ].filter(item => item.value > 0);
  };

  const calculateConsistency = (attendanceData) => {
    if (!attendanceData || attendanceData.length === 0) return { score: 0, streak: 0 };

    const sortedData = [...attendanceData].sort((a, b) => 
      new Date(a.created_at) - new Date(b.created_at)
    );

    let currentStreak = 0;
    let maxStreak = 0;
    let lastDate = null;

    sortedData.forEach(record => {
      const currentDate = new Date(record.created_at).toDateString();
      
      if (record.status === 'present' || record.status === 'late') {
        if (lastDate && currentDate !== lastDate) {
          currentStreak++;
          maxStreak = Math.max(maxStreak, currentStreak);
        } else if (!lastDate) {
          currentStreak = 1;
          maxStreak = 1;
        }
      } else {
        currentStreak = 0;
      }
      
      lastDate = currentDate;
    });

    const consistencyScore = attendanceData.length > 0 
      ? Math.round((maxStreak / attendanceData.length) * 100)
      : 0;

    return {
      score: consistencyScore,
      streak: maxStreak
    };
  };

  const getDayName = (dayNumber) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayNumber] || 'Monday';
  };

  const generatePDFReport = () => {
    if (!reportData || !selectedStudent) return;

    const printWindow = window.open('', '_blank');
    const { startDate, endDate } = getDateRange();
    
    const studentName = `${selectedStudent.firstname} ${selectedStudent.lastname}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Student Report - ${studentName}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
          .header { text-align: center; border-bottom: 2px solid #059669; padding-bottom: 20px; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #059669; }
          .student-info { background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
          .info-row { display: flex; justify-content: space-between; margin-bottom: 10px; }
          .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
          .stat-card { background: white; border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; text-align: center; }
          .stat-value { font-size: 28px; font-weight: bold; color: #059669; }
          .stat-title { font-size: 14px; color: #6b7280; margin-top: 5px; }
          .section { margin-bottom: 30px; }
          .section-title { font-size: 20px; font-weight: bold; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 10px; margin-bottom: 20px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #e5e7eb; padding: 12px; text-align: left; }
          .table th { background: #f9fafb; font-weight: bold; }
          .insight-box { background: #f0fdf4; border-left: 4px solid #16a34a; padding: 15px; margin-bottom: 15px; }
          @media print {
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">RollPoint QR Attendance System</div>
          <h2>Student Attendance Report</h2>
          <p>Generated on: ${new Date().toLocaleString()}</p>
        </div>

        <div class="student-info">
          <h3>Student Information</h3>
          <div class="info-row">
            <strong>Name:</strong>
            <span>${studentName}</span>
          </div>
          <div class="info-row">
            <strong>Student ID:</strong>
            <span>${selectedStudent.student_id || 'N/A'}</span>
          </div>
          <div class="info-row">
            <strong>School:</strong>
            <span>${selectedStudent.schools?.name || 'N/A'}</span>
          </div>
          <div class="info-row">
            <strong>Company:</strong>
            <span>${selectedStudent.companies?.name || 'N/A'}</span>
          </div>
          <div class="info-row">
            <strong>Platoon:</strong>
            <span>${selectedStudent.platoons?.name || 'N/A'}</span>
          </div>
          <div class="info-row">
            <strong>Report Period:</strong>
            <span>${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Performance Summary</div>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-value">${reportData.attendanceRate}%</div>
              <div class="stat-title">Attendance Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${reportData.uniqueDates}</div>
              <div class="stat-title">Classes Attended</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${reportData.presentCount}</div>
              <div class="stat-title">Present</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${reportData.lateCount}</div>
              <div class="stat-title">Late</div>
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

        <div class="section">
          <div class="section-title">Insights</div>
          <div class="insight-box">
            <strong>Most Common Check-in Time:</strong> ${reportData.timeData.peakHour}:00 - ${reportData.timeData.peakHour + 1}:00
          </div>
          <div class="insight-box">
            <strong>Most Active Day:</strong> ${getDayName(reportData.timeData.peakDay)}
          </div>
          <div class="insight-box">
            <strong>Attendance Streak:</strong> ${reportData.consistency.streak} consecutive attendances
          </div>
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

  if (loading && !students.length) {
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
          <label className="filter-label">Select Student</label>
          <select 
            value={selectedStudent?.id || ''} 
            onChange={(e) => {
              const student = students.find(s => s.id === e.target.value);
              setSelectedStudent(student);
            }}
            className="filter-select"
          >
            <option value="">-- Select Student --</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {`${student.firstname} ${student.lastname}`}
              </option>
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
          {selectedStudent && (
            <button
              onClick={generatePDFReport}
              className="export-pdf-btn"
            >
              <Printer className="icon-sm" />
              Print/PDF
            </button>
          )}
        </div>
      </div>

      {/* Report Content */}
      {!selectedStudent ? (
        <div className="empty-state">
          <Filter className="empty-icon" />
          <h3>Select a student to view report</h3>
          <p>Choose a student from the dropdown above to generate their attendance report</p>
        </div>
      ) : !reportData ? (
        <div className="loading-container">
          <p>Loading report data...</p>
        </div>
      ) : (
        <div className="report-content">
          {/* Student Info Card */}
          <div className="student-info-card">
            <div className="student-avatar">
              <User className="icon-lg" />
            </div>
            <div className="student-details">
              <h2>{`${selectedStudent.firstname} ${selectedStudent.lastname}`}</h2>
              <div className="student-meta">
                <span>ID: {selectedStudent.student_id || 'N/A'}</span>
                <span>•</span>
                <span>School: {selectedStudent.schools?.name || 'N/A'}</span>
                <span>•</span>
                <span>Company: {selectedStudent.companies?.name || 'N/A'}</span>
                <span>•</span>
                <span>Platoon: {selectedStudent.platoons?.name || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="stats-grid">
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
                  <p className="stat-card-title">Classes Attended</p>
                  <p className="stat-card-value">{reportData.uniqueDates}</p>
                </div>
                <div className="stat-card-icon blue">
                  <Calendar className="icon-md" />
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <div>
                  <p className="stat-card-title">Present Count</p>
                  <p className="stat-card-value">{reportData.presentCount}</p>
                </div>
                <div className="stat-card-icon green">
                  <UserCheck className="icon-md" />
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <div>
                  <p className="stat-card-title">Attendance Streak</p>
                  <p className="stat-card-value">{reportData.consistency.streak}</p>
                </div>
                <div className="stat-card-icon orange">
                  <Award className="icon-md" />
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
                <Activity className="status-icon" />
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
                    <Line type="monotone" dataKey="attendance_rate" stroke="#059669" name="Attendance Rate %" dot={false} />
                    <Line type="monotone" dataKey="present" stroke="#16a34a" name="Present" dot={false} />
                    <Line type="monotone" dataKey="late" stroke="#d97706" name="Late" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Status Distribution */}
            {reportData.statusBreakdown.length > 0 && (
              <div className="chart-card">
                <h3 className="card-title">Status Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={reportData.statusBreakdown}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      dataKey="value"
                    >
                      {reportData.statusBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Time Insights */}
            {reportData.timeData.peakHour !== undefined && (
              <div className="chart-card">
                <h3 className="card-title">Time Insights</h3>
                <div className="insights-content">
                  <div className="insight-item peak-hour">
                    <div className="insight-header">
                      <Clock className="insight-icon" />
                      <span className="insight-label">Most Common Check-in</span>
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

            {/* Performance Summary */}
            <div className="chart-card">
              <h3 className="card-title">Performance Summary</h3>
              <div className="performance-summary">
                <div className="summary-item">
                  <span className="summary-label">Total Records</span>
                  <span className="summary-value">{reportData.totalRecords}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Attendance Rate</span>
                  <span className="summary-value success">{reportData.attendanceRate}%</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Consistency Score</span>
                  <span className="summary-value">{reportData.consistency.score}%</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Best Streak</span>
                  <span className="summary-value">{reportData.consistency.streak} days</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentReports;