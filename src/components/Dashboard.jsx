import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Building2, 
  Shield, 
  UserCheck,
  TrendingUp,
  Activity,
  Calendar,
  Star,
  Download,
  Clock,
  BarChart3,
  GraduationCap,
  MapPin,
  UserMinus,
  AlertTriangle,
  Printer
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Admin.css';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const Dashboard = ({ setActiveTab }) => {
  const [stats, setStats] = useState({
    totalPersonnel: 0,
    activeCompanies: 0,
    todayAttendance: 0,
    totalPlatoons: 0,
    attendanceRate: 0,
    totalClasses: 0,
    perfectAttendance: 0,
    presentCount: 0,
    lateCount: 0,
    absentCount: 0,
    totalInstructors: 0,
    totalStudents: 0,
    averageClassSize: 0,
    totalSchools: 0,
    totalRanks: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [weeklyTrends, setWeeklyTrends] = useState([]);
  const [topStudents, setTopStudents] = useState([]);
  const [timeAnalysis, setTimeAnalysis] = useState({});
  const [demographicData, setDemographicData] = useState({});
  const [companyPerformance, setCompanyPerformance] = useState([]);
  const [attendanceByMethod, setAttendanceByMethod] = useState({});
  const [riskAnalysis, setRiskAnalysis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState('week');
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, [selectedTimeframe]);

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

const fetchDashboardData = async () => {
  setLoading(true);

  try {
    const { startDate, endDate } = getDateRange();
    
    // ✅ Use stored procedure for users
    const [
      { data: usersData, error: usersError },
      { data: companiesData, error: companiesError },
      { data: platoonsData, error: platoonsError },
      { data: attendanceData, error: attendanceError },
      { data: todayAttendanceData, error: todayAttendanceError },
      { data: schoolsData, error: schoolsError },
      { data: ranksData, error: ranksError },
      { data: instructorAssignments, error: assignmentsError }
    ] = await Promise.all([
      supabase.rpc('get_users_with_details'), // <-- PROCEDURE CALL
      supabase.from("companies").select("id, name"),
      supabase.from("platoons").select("id, name, company_id"),
      supabase
        .from("attendance")
        .select("id, status, created_at, user_id, entry_method")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString()),
      supabase
        .from("attendance")
        .select("id, status, created_at, entry_method")
        .gte("created_at", new Date().toISOString().split('T')[0]),
      supabase.from("schools").select("id, name"),
      supabase.from("ranks").select("id, name"),
      supabase
        .from("instructor_assignments")
        .select("instructor_id, company_id, platoon_id")
    ]);

    if (usersError) console.error("Users RPC error:", usersError);
    console.log("Users with details RPC result:", usersData); // 👀 Verify this in console
    if (companiesError) console.error("Companies error:", companiesError);
    if (attendanceError) console.error("Attendance error:", attendanceError);

    // Filter users by role (Students / Instructors)
    const studentData = usersData?.filter(user => user.role === 'Student') || [];
    const instructorData = usersData?.filter(user => user.role === 'Instructor') || [];
    
    const totalPersonnel = usersData?.length || 0;
    const activeCompanies = companiesData?.length || 0;
    const totalPlatoons = platoonsData?.length || 0;
    const todayAttendance = todayAttendanceData?.length || 0;
    const totalSchools = schoolsData?.length || 0;
    const totalRanks = ranksData?.length || 0;
    
    // Calculate comprehensive attendance stats
    const totalRecords = attendanceData?.length || 0;
    const presentRecords = attendanceData?.filter(r => r.status === 'present').length || 0;
    const lateRecords = attendanceData?.filter(r => r.status === 'late').length || 0;
    const absentCount = totalRecords - presentRecords - lateRecords;
    
    const attendanceRate = totalRecords > 0 
      ? Math.round(((presentRecords + lateRecords) / totalRecords) * 100) 
      : 0;

    // Calculate unique class days
    const uniqueDates = attendanceData
      ? [...new Set(attendanceData.map(r => r.created_at.split('T')[0]))].length
      : 0;

    // Calculate perfect attendance
    const studentAttendance = {};
    attendanceData?.forEach(record => {
      const userId = record.user_id;
      if (record.status === 'present') {
        studentAttendance[userId] = (studentAttendance[userId] || 0) + 1;
      }
    });

    const perfectAttendanceCount = Object.values(studentAttendance)
      .filter(days => days >= uniqueDates).length;

    // Calculate average class size
    const averageClassSize = totalPlatoons > 0 
      ? Math.round(studentData.length / totalPlatoons) 
      : 0;

    setStats({
      totalPersonnel,
      activeCompanies,
      todayAttendance,
      totalPlatoons,
      attendanceRate,
      totalClasses: uniqueDates,
      perfectAttendance: perfectAttendanceCount,
      presentCount: presentRecords,
      lateCount: lateRecords,
      absentCount,
      totalInstructors: instructorData.length,
      totalStudents: studentData.length,
      averageClassSize,
      totalSchools,
      totalRanks
    });

    // Generate advanced analytics
await Promise.all([
  fetchWeeklyTrends(attendanceData),
  fetchTopStudents(studentData, attendanceData),
  fetchTimeAnalysis(attendanceData), // ✅ this already updates attendanceByMethod
  fetchDemographicData(usersData),
  fetchCompanyPerformance(companiesData, platoonsData, attendanceData, studentData),
  fetchRiskAnalysis(studentData, attendanceData)
]);


    // Generate recent activity
    const recentUsers = usersData
      ?.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      ?.slice(0, 5) || [];

    const activityItems = recentUsers.map(user => ({
      id: user.id,
      type: 'user_registered',
      text: `New ${user.role.toLowerCase()} ${user.firstname} ${user.lastname} registered`,
      time: formatTimeAgo(user.created_at),
      icon: 'user'
    }));

    setRecentActivity(activityItems);

  } catch (error) {
    console.error("Error fetching dashboard data:", error);
  } finally {
    setLoading(false);
  }
};

  const fetchWeeklyTrends = async (attendanceData) => {
    if (!attendanceData) return;

    const weeklyData = {};
    
    attendanceData.forEach(record => {
      const date = new Date(record.created_at);
      const weekStart = new Date(date.getTime() - (date.getDay() * 24 * 60 * 60 * 1000));
      const weekKey = `${weekStart.getDate()}/${weekStart.getMonth() + 1}`;
      
      if (!weeklyData[weekKey]) {
        weeklyData[weekKey] = { present: 0, late: 0, absent: 0};
      }
      
      weeklyData[weekKey][record.status] = (weeklyData[weekKey][record.status] || 0) + 1;
    });

    const trends = Object.entries(weeklyData).map(([week, data]) => {
      const total = Object.values(data).reduce((sum, count) => sum + count, 0);
      return {
        week,
        attendance_rate: total > 0 ? Math.round(((data.present + data.late) / total) * 100) : 0,
        ...data
      };
    });

    setWeeklyTrends(trends);
  };

  const fetchTopStudents = async (studentData, attendanceData) => {
    if (!studentData || !attendanceData) return;

    const studentStats = {};
    
    studentData.forEach(student => {
      const records = attendanceData.filter(r => r.user_id === student.id);
      const present = records.filter(r => r.status === 'present').length;
      const late = records.filter(r => r.status === 'late').length;
      const total = records.length;
      
      studentStats[student.id] = {
        name: `${student.firstname} ${student.lastname}`,
        company: student.companies?.name || 'N/A',
        platoon: student.platoons?.name || 'N/A',
        attendance_rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
        present,
        late,
        absent: total - present - late,
        total
      };
    });

    const sortedStudents = Object.entries(studentStats)
      .map(([id, stats]) => ({ id, ...stats }))
      .sort((a, b) => b.attendance_rate - a.attendance_rate)
      .slice(0, 10);

    setTopStudents(sortedStudents);
  };

  const fetchTimeAnalysis = async (attendanceData) => {
    if (!attendanceData) return;

    const hourlyData = {};
    const dailyData = {};
    const methodData = {};

    attendanceData.forEach(record => {
      const date = new Date(record.created_at);
      const hour = date.getHours();
      const weekday = date.getDay();

      hourlyData[hour] = (hourlyData[hour] || 0) + 1;
      dailyData[weekday] = (dailyData[weekday] || 0) + 1;
      methodData[record.entry_method] = (methodData[record.entry_method] || 0) + 1;
    });

    const peakHour = Object.entries(hourlyData).length > 0
      ? Object.entries(hourlyData).reduce((a, b) => a[1] > b[1] ? a : b)[0]
      : 8;

    const peakDay = Object.entries(dailyData).length > 0
      ? Object.entries(dailyData).reduce((a, b) => a[1] > b[1] ? a : b)[0]
      : 1;

    setTimeAnalysis({
      hourly: hourlyData,
      daily: dailyData,
      peakHour: parseInt(peakHour),
      peakDay: parseInt(peakDay)
    });

    setAttendanceByMethod(methodData);
  };

  const fetchDemographicData = async (usersData) => {
    if (!usersData) return;

    const demographics = {
      byGender: {},
      byAge: {},
      byRegion: {},
      bySchool: {},
      byRank: {}
    };

    usersData.forEach(user => {
      // Gender distribution
      if (user.sex) {
        demographics.byGender[user.sex] = (demographics.byGender[user.sex] || 0) + 1;
      }

      // Age distribution
      if (user.birthdate) {
        const age = Math.floor((new Date() - new Date(user.birthdate)) / (365.25 * 24 * 60 * 60 * 1000));
        const ageGroup = age < 20 ? 'Under 20' : age < 25 ? '20-24' : age < 30 ? '25-29' : '30+';
        demographics.byAge[ageGroup] = (demographics.byAge[ageGroup] || 0) + 1;
      }

      // Regional distribution
      if (user.addresses?.region) {
        demographics.byRegion[user.addresses.region] = (demographics.byRegion[user.addresses.region] || 0) + 1;
      }

      // School distribution
      if (user.schools?.name) {
        demographics.bySchool[user.schools.name] = (demographics.bySchool[user.schools.name] || 0) + 1;
      }

      // Rank distribution
      if (user.ranks?.name) {
        demographics.byRank[user.ranks.name] = (demographics.byRank[user.ranks.name] || 0) + 1;
      }
    });

    setDemographicData(demographics);
  };

  const fetchCompanyPerformance = async (companiesData, platoonsData, attendanceData, studentData) => {
    if (!companiesData || !attendanceData) return;

    const companyStats = {};

    companiesData.forEach(company => {
      const companyPlatoons = platoonsData?.filter(p => p.company_id === company.id) || [];
      const companyStudents = studentData?.filter(s => s.company_id === company.id) || [];
      const companyAttendance = attendanceData?.filter(a => 
        companyStudents.some(s => s.id === a.user_id)
      ) || [];

      const present = companyAttendance.filter(a => a.status === 'present').length;
      const late = companyAttendance.filter(a => a.status === 'late').length;
      const total = companyAttendance.length;

      companyStats[company.id] = {
        name: company.name,
        totalStudents: companyStudents.length,
        totalPlatoons: companyPlatoons.length,
        attendanceRate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
        averageClassSize: companyPlatoons.length > 0 ? Math.round(companyStudents.length / companyPlatoons.length) : 0
      };
    });

    const sortedCompanies = Object.entries(companyStats)
      .map(([id, stats]) => ({ id, ...stats }))
      .sort((a, b) => b.attendanceRate - a.attendanceRate);

    setCompanyPerformance(sortedCompanies);
  };

  const fetchRiskAnalysis = async (studentData, attendanceData) => {
    if (!studentData || !attendanceData) return;

    const riskStudents = [];

    studentData.forEach(student => {
      const studentAttendance = attendanceData.filter(a => a.user_id === student.id);
      const recentAttendance = studentAttendance
        .filter(a => new Date(a.created_at) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));

      const totalRecent = recentAttendance.length;
      const absentRecent = recentAttendance.filter(a => a.status === 'absent').length;
      const lateRecent = recentAttendance.filter(a => a.status === 'late').length;

      // Risk factors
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
          riskScore,
          riskFactors,
          absentRate: Math.round(absentRate),
          lateRate: Math.round(lateRate)
        });
      }
    });

    setRiskAnalysis(riskStudents.sort((a, b) => b.riskScore - a.riskScore).slice(0, 10));
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Less than an hour ago';
    if (diffInHours === 1) return '1 hour ago';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return '1 day ago';
    return `${diffInDays} days ago`;
  };

  const getDayName = (dayNumber) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayNumber] || 'Monday';
  };

  const generatePDFReport = () => {
    const printWindow = window.open('', '_blank');
    const { startDate, endDate } = getDateRange();
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Attendance Analytics Report</title>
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
          .risk-high { background: #fef2f2; color: #dc2626; }
          .risk-medium { background: #fffbeb; color: #d97706; }
          .trend-positive { color: #059669; }
          .trend-negative { color: #dc2626; }
          .page-break { page-break-before: always; }
          @media print {
            .no-print { display: none; }
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">RollPoint QR Attendance System</div>
          <h2>Comprehensive Analytics Report</h2>
          <p>Generated on: ${new Date().toLocaleString()}</p>
        </div>

        <div class="report-info">
          <strong>Report Period:</strong> ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}<br>
          <strong>Timeframe:</strong> ${selectedTimeframe.toUpperCase()}<br>
          <strong>Total Records Analyzed:</strong> ${stats.totalPersonnel} Personnel, ${stats.totalClasses} Classes
        </div>

        <div class="section">
          <div class="section-title">Overall Statistics</div>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-value">${stats.totalPersonnel}</div>
              <div class="stat-title">Total Personnel</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${stats.attendanceRate}%</div>
              <div class="stat-title">Attendance Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${stats.totalClasses}</div>
              <div class="stat-title">Total Classes</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${stats.totalStudents}</div>
              <div class="stat-title">Total Students</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${stats.totalInstructors}</div>
              <div class="stat-title">Total Instructors</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${stats.perfectAttendance}</div>
              <div class="stat-title">Perfect Attendance</div>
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
              <td>${stats.presentCount}</td>
              <td>${((stats.presentCount / (stats.presentCount + stats.lateCount + stats.absentCount)) * 100).toFixed(1)}%</td>
            </tr>
            <tr>
              <td>Late</td>
              <td>${stats.lateCount}</td>
              <td>${((stats.lateCount / (stats.presentCount + stats.lateCount + stats.absentCount)) * 100).toFixed(1)}%</td>
            </tr>
           
            <tr>
              <td>Absent</td>
              <td>${stats.absentCount}</td>
              <td>${((stats.absentCount / (stats.presentCount + stats.lateCount + stats.absentCount)) * 100).toFixed(1)}%</td>
            </tr>
          </table>
        </div>

        <div class="page-break"></div>

        <div class="section">
          <div class="section-title">Top Performing Students</div>
          <table class="table">
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th>Company</th>
              <th>Platoon</th>
              <th>Attendance Rate</th>
              <th>Present</th>
              <th>Late</th>
            </tr>
            ${topStudents.map((student, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>${student.name}</td>
                <td>${student.company}</td>
                <td>${student.platoon}</td>
                <td>${student.attendance_rate}%</td>
                <td>${student.present}</td>
                <td>${student.late}</td>
              </tr>
            `).join('')}
          </table>
        </div>

        <div class="section">
          <div class="section-title">Company Performance</div>
          <table class="table">
            <tr>
              <th>Company</th>
              <th>Total Students</th>
              <th>Attendance Rate</th>
              <th>Avg Class Size</th>
            </tr>
            ${companyPerformance.map(company => `
              <tr>
                <td>${company.name}</td>
                <td>${company.totalStudents}</td>
                <td>${company.attendanceRate}%</td>
                <td>${company.averageClassSize}</td>
              </tr>
            `).join('')}
          </table>
        </div>

        ${riskAnalysis.length > 0 ? `
        <div class="section">
          <div class="section-title">At-Risk Students</div>
          <table class="table">
            <tr>
              <th>Name</th>
              <th>Company</th>
              <th>Risk Score</th>
              <th>Primary Risk Factors</th>
            </tr>
            ${riskAnalysis.map(student => `
              <tr class="${student.riskScore >= 4 ? 'risk-high' : 'risk-medium'}">
                <td>${student.name}</td>
                <td>${student.company}</td>
                <td>${student.riskScore}/5</td>
                <td>${student.riskFactors.join(', ')}</td>
              </tr>
            `).join('')}
          </table>
        </div>
        ` : ''}

        <div class="section">
          <div class="section-title">Time Analysis</div>
          <p><strong>Peak Check-in Hour:</strong> ${timeAnalysis.peakHour}:00 - ${timeAnalysis.peakHour + 1}:00</p>
          <p><strong>Most Active Day:</strong> ${getDayName(timeAnalysis.peakDay)}</p>
          <p><strong>Entry Method Distribution:</strong></p>
          <ul>
            ${Object.entries(attendanceByMethod).map(([method, count]) => `
              <li>${method}: ${count} (${((count / Object.values(attendanceByMethod).reduce((a, b) => a + b, 0)) * 100).toFixed(1)}%)</li>
            `).join('')}
          </ul>
        </div>

        <div class="section">
          <div class="section-title">Summary & Recommendations</div>
          <ul>
            <li><strong>Overall Performance:</strong> ${stats.attendanceRate >= 85 ? 'Excellent' : stats.attendanceRate >= 70 ? 'Good' : 'Needs Improvement'} attendance rate of ${stats.attendanceRate}%</li>
            <li><strong>Peak Activity:</strong> Most students check in during ${timeAnalysis.peakHour}:00 hour on ${getDayName(timeAnalysis.peakDay)}s</li>
            ${stats.perfectAttendance > 0 ? `<li><strong>Recognition:</strong> ${stats.perfectAttendance} students achieved perfect attendance</li>` : ''}
            ${riskAnalysis.length > 0 ? `<li><strong>Attention Required:</strong> ${riskAnalysis.length} students identified as at-risk for attendance issues</li>` : ''}
            <li><strong>System Usage:</strong> ${Object.entries(attendanceByMethod).map(([method, count]) => `${((count / Object.values(attendanceByMethod).reduce((a, b) => a + b, 0)) * 100).toFixed(0)}% via ${method}`).join(', ')}</li>
          </ul>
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p>Loading comprehensive analytics...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="header-title">Comprehensive Analytics Dashboard</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {/* Timeframe Selector */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {['week', 'month', 'semester'].map(timeframe => (
              <button
                key={timeframe}
                onClick={() => setSelectedTimeframe(timeframe)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #e5e7eb',
                  backgroundColor: selectedTimeframe === timeframe ? '#059669' : 'white',
                  color: selectedTimeframe === timeframe ? 'white' : '#6b7280',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  textTransform: 'capitalize'
                }}
              >
                {timeframe}
              </button>
            ))}
          </div>
          
          {/* Export PDF Button */}
          <button
            onClick={generatePDFReport}
            disabled={exportLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              backgroundColor: '#059669',
              color: 'white',
              border: 'none',
              borderRadius: '0.5rem',
              cursor: exportLoading ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500'
            }}
          >
            <Printer style={{ height: '1rem', width: '1rem' }} />
            Print/PDF Report
          </button>
        </div>
      </div>
      
      {/* Enhanced Stats Grid */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-card-header">
            <div>
              <p className="stat-card-title">Total Personnel</p>
              <p className="stat-card-value">{stats.totalPersonnel}</p>
            </div>
            <div className="stat-card-icon" style={{backgroundColor: '#f0fdf4'}}>
              <Users className="h-6 w-6" style={{color: '#16a34a', height: '1.5rem', width: '1.5rem'}} />
            </div>
          </div>
          <div className="stat-card-trend">
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
              {stats.totalStudents}S / {stats.totalInstructors}I
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div>
              <p className="stat-card-title">Attendance Rate</p>
              <p className="stat-card-value">{stats.attendanceRate}%</p>
            </div>
            <div className="stat-card-icon" style={{backgroundColor: '#f0fdf4'}}>
              <TrendingUp className="h-6 w-6" style={{color: '#16a34a', height: '1.5rem', width: '1.5rem'}} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div>
              <p className="stat-card-title">Total Classes</p>
              <p className="stat-card-value">{stats.totalClasses}</p>
            </div>
            <div className="stat-card-icon" style={{backgroundColor: '#dbeafe'}}>
              <Calendar className="h-6 w-6" style={{color: '#2563eb', height: '1.5rem', width: '1.5rem'}} />
            </div>
          </div>
        </div>

     

        <div className="stat-card">
          <div className="stat-card-header">
            <div>
              <p className="stat-card-title">Companies</p>
              <p className="stat-card-value">{stats.activeCompanies}</p>
            </div>
            <div className="stat-card-icon" style={{backgroundColor: '#fef3c7'}}>
              <Building2 className="h-6 w-6" style={{color: '#d97706', height: '1.5rem', width: '1.5rem'}} />
            </div>
          </div>
          <div className="stat-card-trend">
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
              {stats.totalPlatoons} Platoons
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div>
              <p className="stat-card-title">Avg Class Size</p>
              <p className="stat-card-value">{stats.averageClassSize}</p>
            </div>
            <div className="stat-card-icon" style={{backgroundColor: '#ecfdf5'}}>
              <GraduationCap className="h-6 w-6" style={{color: '#10b981', height: '1.5rem', width: '1.5rem'}} />
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Status Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ 
          padding: '1rem', 
          backgroundColor: '#f0fdf4', 
          borderRadius: '0.75rem',
          border: '1px solid #bbf7d0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '0.875rem', color: '#15803d', fontWeight: '500' }}>Present</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#15803d' }}>{stats.presentCount}</p>
            </div>
            <UserCheck style={{ height: '2rem', width: '2rem', color: '#15803d' }} />
          </div>
        </div>

        <div style={{ 
          padding: '1rem', 
          backgroundColor: '#fffbeb', 
          borderRadius: '0.75rem',
          border: '1px solid #fde68a'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '0.875rem', color: '#d97706', fontWeight: '500' }}>Late</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#d97706' }}>{stats.lateCount}</p>
            </div>
            <Clock style={{ height: '2rem', width: '2rem', color: '#d97706' }} />
          </div>
        </div>


        <div style={{ 
          padding: '1rem', 
          backgroundColor: '#fef2f2', 
          borderRadius: '0.75rem',
          border: '1px solid #fecaca'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '0.875rem', color: '#dc2626', fontWeight: '500' }}>Absent</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#dc2626' }}>{stats.absentCount}</p>
            </div>
            <UserMinus style={{ height: '2rem', width: '2rem', color: '#dc2626' }} />
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="content-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {/* Company Performance */}
        
{Object.keys(demographicData).length > 0 && (
  <>
    {/* Gender Distribution - Pie Chart */}
    {demographicData.byGender && Object.keys(demographicData.byGender).length > 0 && (
      <div className="activity-card">
        <h3 className="card-title">Gender Distribution</h3>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
           <Pie
  data={Object.entries(demographicData.byGender).map(([name, value]) => ({ name, value }))}
  cx="50%"
  cy="50%"
  labelLine={false}
  label={({ name, percent, x, y }) => (
    <text
      x={x}
      y={y}
      fill="#000"
      textAnchor="middle"
      dominantBaseline="central"
      style={{ fontSize: '12px', fontWeight: 'bold' }}
    >
      {`${name}: ${(percent * 100).toFixed(0)}%`}
    </text>
  )}
  outerRadius={80}
  fill="#8884d8"
  dataKey="value"
>
  {Object.entries(demographicData.byGender).map(([gender], index) => (
    <Cell key={`cell-${index}`} fill={gender === 'Male' ? '#3b82f6' : '#ec4899'} />
  ))}
</Pie>

            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    )}

    {/* Age Distribution - Bar Chart */}
    {demographicData.byAge && Object.keys(demographicData.byAge).length > 0 && (
      <div className="activity-card">
        <h3 className="card-title">Age Distribution</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            data={Object.entries(demographicData.byAge)
              .sort(([a], [b]) => {
                const order = ['Under 20', '20-24', '25-29', '30+'];
                return order.indexOf(a) - order.indexOf(b);
              })
              .map(([age, count]) => ({ age, count }))}
            margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
          >
            <XAxis dataKey="age" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#16a34a" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    )}

    {/* Regional Distribution - Pie Chart */}
    {demographicData.byRegion && Object.keys(demographicData.byRegion).length > 0 && (
      <div className="activity-card">
        <h3 className="card-title">Regional Distribution</h3>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={Object.entries(demographicData.byRegion)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 5)
                .map(([name, value]) => ({ name, value }))}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name.substring(0, 15)}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {Object.entries(demographicData.byRegion)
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
  </>
)}  
        {companyPerformance.length > 0 && (
          <div className="activity-card">
            <h3 className="card-title">Company Performance</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {companyPerformance.slice(0, 6).map((company, index) => (
                <div key={company.id} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.5rem',
                  borderLeft: `4px solid ${index === 0 ? '#16a34a' : index === 1 ? '#d97706' : '#6b7280'}`
                }}>
                  <div>
                    <div style={{ fontWeight: '600', color: '#374151' }}>{company.name}</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                      {company.totalStudents} students • {company.totalPlatoons} platoons
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ 
                      fontSize: '1.25rem', 
                      fontWeight: 'bold', 
                      color: company.attendanceRate >= 85 ? '#16a34a' : company.attendanceRate >= 70 ? '#d97706' : '#dc2626'
                    }}>
                      {company.attendanceRate}%
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      Avg: {company.averageClassSize}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Students */}
        {topStudents.length > 0 && (
          <div className="activity-card">
            <h3 className="card-title">Top Student Performance</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
{topStudents.slice(0, 5).map((student, index) => (
                <div key={student.id} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.5rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      width: '1.75rem',
                      height: '1.75rem',
                      borderRadius: '50%',
                      backgroundColor: index < 3 ? '#16a34a' : '#6b7280',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.875rem',
                      fontWeight: 'bold'
                    }}>
                      {index + 1}
                    </div>
                    <div>
                      <div style={{ fontWeight: '500', color: '#374151' }}>{student.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        {student.company} - {student.platoon}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#16a34a', fontWeight: 'bold' }}>{student.attendance_rate}%</div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      {student.present}P {student.late}L
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* At-Risk Students */}
        {riskAnalysis.length > 0 && (
          <div className="activity-card">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle style={{ height: '1.25rem', width: '1.25rem', color: '#dc2626' }} />
              At-Risk Students
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {riskAnalysis.slice(0, 5).map((student, index) => (
                <div key={index} style={{ 
                  padding: '0.75rem',
                  backgroundColor: student.riskScore >= 4 ? '#fef2f2' : '#fffbeb',
                  borderRadius: '0.5rem',
                  border: `1px solid ${student.riskScore >= 4 ? '#fecaca' : '#fde68a'}`
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                      <div style={{ 
                        fontWeight: '600', 
                        color: student.riskScore >= 4 ? '#dc2626' : '#d97706' 
                      }}>
                        {student.name}
                      </div>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        {student.company}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                        {student.riskFactors.join(', ')}
                      </div>
                    </div>
                    <div style={{ 
                      padding: '0.25rem 0.5rem',
                      borderRadius: '0.375rem',
                      backgroundColor: student.riskScore >= 4 ? '#dc2626' : '#d97706',
                      color: 'white',
                      fontSize: '0.75rem',
                      fontWeight: 'bold'
                    }}>
                      {student.riskScore}/5
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Time Analysis */}
        {timeAnalysis.peakHour !== undefined && (
          <div className="activity-card">
            <h3 className="card-title">Attendance Insights</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ 
                padding: '1rem',
                backgroundColor: '#f0fdf4',
                borderRadius: '0.5rem',
                border: '1px solid #bbf7d0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Clock style={{ height: '1rem', width: '1rem', color: '#16a34a' }} />
                  <span style={{ fontWeight: '500', color: '#16a34a' }}>Peak Check-in Hour</span>
                </div>
                <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
                  {timeAnalysis.peakHour}:00 - {timeAnalysis.peakHour + 1}:00
                </span>
              </div>
              
              <div style={{ 
                padding: '1rem',
                backgroundColor: '#dbeafe',
                borderRadius: '0.5rem',
                border: '1px solid #93c5fd'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <BarChart3 style={{ height: '1rem', width: '1rem', color: '#2563eb' }} />
                  <span style={{ fontWeight: '500', color: '#2563eb' }}>Most Active Day</span>
                </div>
                <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
                  {getDayName(timeAnalysis.peakDay)}
                </span>
              </div>

              {Object.keys(attendanceByMethod).length > 0 && (
  <div className="activity-card">
    <h3 className="card-title">Entry Methods</h3>
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
  <Pie
    data={Object.entries(attendanceByMethod).map(([name, value]) => ({
      name: name.toUpperCase(),
      value
    }))}
    cx="50%"
    cy="50%"
    labelLine={false}
    label={({ name, percent, x, y }) => (
      <text
        x={x}
        y={y}
        fill="#000"
        textAnchor="middle"
        dominantBaseline="central"
        style={{ fontSize: '12px', fontWeight: 'bold' }}
      >
        {`${name}: ${(percent * 100).toFixed(1)}%`}
      </text>
    )}
    outerRadius={70}
    fill="#8884d8"
    dataKey="value"
  >
    {Object.entries(attendanceByMethod).map((entry, index) => (
      <Cell key={`cell-${index}`} fill={index === 0 ? '#16a34a' : '#3b82f6'} />
    ))}
  </Pie>
  <Tooltip />
</PieChart>

    </ResponsiveContainer>
  </div>
)}
            </div>
          </div>
        )}

        {/* Weekly Trends */}
        {weeklyTrends.length > 0 && (
          <div className="activity-card">
            <h3 className="card-title">Weekly Attendance Trends</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {weeklyTrends.map((week, index) => (
                <div key={index} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.5rem'
                }}>
                  <span style={{ fontWeight: '500' }}>Week {week.week}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.875rem' }}>
                    <span style={{ 
                      color: week.attendance_rate >= 85 ? '#16a34a' : week.attendance_rate >= 70 ? '#d97706' : '#dc2626',
                      fontWeight: '600'
                    }}>
                      {week.attendance_rate}%
                    </span>
                    <span style={{ color: '#6b7280' }}>
                      P:{week.present} L:{week.late} A:{week.absent}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        
        {/* Recent Activity */}
        <div className="activity-card">
          <h3 className="card-title">Recent Activity</h3>
          <div className="activity-list">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity, index) => (
                <div key={activity.id || index} className="activity-item">
                  <div className="activity-icon" style={{
                    backgroundColor: activity.icon === 'company' ? '#dbeafe' : '#f0fdf4'
                  }}>
                    {activity.icon === 'company' ? (
                      <Building2 className="h-4 w-4" style={{color: '#2563eb', height: '1rem', width: '1rem'}} />
                    ) : (
                      <UserCheck className="h-4 w-4" style={{color: '#16a34a', height: '1rem', width: '1rem'}} />
                    )}
                  </div>
                  <div>
                    <p className="activity-text">{activity.text}</p>
                    <p className="activity-time">{activity.time}</p>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: '#6b7280' }}>No recent activity</p>
            )}
          </div>
        </div>
        

      </div>
    </div>
  );
};

export default Dashboard;