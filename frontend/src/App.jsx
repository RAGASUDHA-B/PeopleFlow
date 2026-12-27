import React, { useEffect, useState } from 'react';
import { api, clearSession, getSavedUser, getToken, saveSession } from './services/api';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      const result = await api.login(email, password);
      saveSession(result.data.token, result.data.user);
      onLogin(result.data.user);
    } catch (err) { setError(err.message); }
  }
  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="brand"><span className="brand-mark">P</span><span>PeopleFlow</span></div>
        <p className="eyebrow">HR & payroll workspace</p>
        <h1>Welcome back</h1>
        <form onSubmit={submit}>
          <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
          {error && <div className="alert error">{error}</div>}
          <button className="primary" type="submit">Sign in</button>
        </form>
        <div className="demo-accounts">
          <b>Demo accounts</b>
          <span>admin@peopleflow.test / Admin@123</span>
          <span>hr@peopleflow.test / Hr@12345</span>
          <span>ethan.clark@peopleflow.test / Employee@123</span>
        </div>
      </section>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(getSavedUser);
  const [page, setPage] = useState('Overview');
  if (!getToken() || !user) return <Login onLogin={setUser} />;
  const admin = user.role === 'admin' || user.role === 'hr';
  const nav = ['Overview', ...(admin ? ['Employees'] : ['My Profile']), 'Attendance', 'Leave', ...(admin ? ['Payroll', 'Reports'] : ['Payroll'])];
  function logout() { clearSession(); setUser(null); }
  return (
    <div className="app-shell">
      <aside>
        <div className="brand"><span className="brand-mark">P</span><span>PeopleFlow</span></div>
        <nav>{nav.map(item => <button className={page === item ? 'active' : ''} key={item} onClick={() => setPage(item)}>{item}</button>)}</nav>
        <button className="logout" onClick={logout}>Sign out</button>
      </aside>
      <main>
        <header><div><p>PeopleFlow workspace</p><h1>{page}</h1></div><div className="avatar">{user.email[0].toUpper? user.email[0].toUpperCase():''}</div></header>
        {page === 'Overview' && <Overview admin={admin} />}
        {page === 'Employees' && <Employees />}
        {page === 'My Profile' && <Profile user={user} />}
        {page === 'Attendance' && <Attendance />}
        {page === 'Leave' && <Leave user={user} admin={admin} />}
        {page === 'Payroll' && <Payroll admin={admin} />}
        {page === 'Reports' && <Reports />}
      </main>
    </div>
  );
}

function Overview({ admin }) {
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  useEffect(() => {
    (async () => {
      try {
        if (admin) setEmployees((await api.employees()).data);
        setAttendance((await api.attendance()).data);
      } catch {}
    })();
  }, [admin]);
  return (
    <section>
      <div className="cards">
        <Card label="Employees" value={admin ? employees.length : 'Self'} tone="green" />
        <Card label="Attendance records" value={attendance.length} tone="gold" />
        <Card label="Workspace" value="Online" tone="blue" />
      </div>
      <div className="panel"><h2>PeopleFlow overview</h2><p>Manage employee records, attendance, leave requests, and monthly payroll from one secure workspace.</p></div>
    </section>
  );
}

function Card({ label, value, tone }) { return <article className={`card ${tone}`}><p>{label}</p><strong>{value}</strong></article>; }

function Employees() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  async function load(value='') { try { setRows((await api.employees(value)).data); } catch (err) { setError(err.message); } }
  useEffect(() => { load(); }, []);
  async function add(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api.createEmployee(Object.fromEntries(form));
      setShowForm(false); load();
    } catch (err) { setError(err.message); }
  }
  async function deactivate(id) { if (confirm('Deactivate this employee?')) { await api.deactivateEmployee(id); load(search); } }
  return (
    <section>
      <div className="toolbar"><input placeholder="Search employees..." value={search} onChange={e => { setSearch(e.target.value); load(e.target.value); }} /><button className="primary" onClick={() => setShowForm(!showForm)}>Add employee</button></div>
      {error && <div className="alert error">{error}</div>}
      {showForm && <form className="panel grid-form" onSubmit={add}>
        {['employeeCode','firstName','lastName','email','phone','department','designation','hireDate'].map(name => <label key={name}>{name.replace(/([A-Z])/g,' $1')}<input name={name} type={name==='hireDate'? 'date': name==='email'? 'email':'text'} required={name !== 'phone'} /></label>)}
        <button className="primary" type="submit">Save employee</button>
      </form>}
      <Table headers={['Code','Name','Department','Designation','Status','Action']} rows={rows.map(r => [r.employee_code, `${r.first_name} ${r.last_name}`, r.department, r.designation, r.is_active?'Active':'Inactive', r.is_active ? <button className="link danger" onClick={() => deactivate(r.id)}>Deactivate</button> : 'Deactivated'])} />
    </section>
  );
}

function Table({ headers, rows }) {
  return <div className="table-wrap"><table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((row,i) => <tr key={i}>{row.map((cell,j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>;
}

function Profile({ user }) {
  const [employee, setEmployee] = useState(null);
  useEffect(() => { if (user.employeeId) api.employees().then(r => setEmployee(r.data.find(e => e.id === user.employeeId))).catch(() => {}); }, [user]);
  return <div className="panel">{employee ? <><h2>{employee.first_name} {employee.last_name}</h2><p>{employee.designation} · {employee.department}</p><p>{employee.email}</p></> : <p>No linked fictional employee profile for this account.</p>}</div>;
}

function Attendance() {
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');
  async function load() { setRows((await api.attendance()).data); }
  useEffect(() => { load(); }, []);
  async function action(type) { try { await (type === 'in' ? api.checkIn() : api.checkOut()); setMessage(`Successfully checked ${type === 'in' ? 'in' : 'out'}`); load(); } catch (err) { setMessage(err.message); } }
  return <section><div className="toolbar"><button className="primary" onClick={() => action('in')}>Check in</button><button className="secondary" onClick={() => action('out')}>Check out</button></div>{message && <div className="alert">{message}</div>}<Table headers={['Date','Check in','Check out','Status']} rows={rows.map(r => [r.work_date,r.check_in_at ? new Date(r.check_in_at).toLocaleTimeString():'-',r.check_out_at ? new Date(r.check_out_at).toLocaleTimeString():'-',r.status])} /></section>;
}

function Leave({ user, admin }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  async function load() { setRows((await api.leaves()).data); }
  useEffect(() => { load(); }, []);
  async function apply(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try { await api.createLeave(Object.fromEntries(form)); event.currentTarget.reset(); load(); } catch (err) { setError(err.message); }
  }
  async function review(id,status) { await api.reviewLeave(id,status); load(); }
  return <section>
    {!admin && <form className="panel grid-form" onSubmit={apply}><h2>Apply for leave</h2>{error && <div className="alert error">{error}</div>}<label>Employee ID<input name="employeeId" defaultValue={user.employeeId || ''} readOnly /></label><label>Type<select name="leaveType"><option value="annual">Annual</option><option value="sick">Sick</option><option value="casual">Casual</option><option value="unpaid">Unpaid</option></select></label><label>Start<input name="startDate" type="date" required /></label><label>End<input name="endDate" type="date" required /></label><label className="wide">Reason<textarea name="reason" required /></label><button className="primary" type="submit">Submit request</button></form>}
    <Table headers={['Employee','Type','Dates','Status','Action']} rows={rows.map(r => [`${r.first_name || ''} ${r.last_name || ''}`.trim() || r.employee_id,r.leave_type,`${r.start_date} — ${r.end_date}`,r.status,admin && r.status==='pending' ? <><button className="link" onClick={() => review(r.id,'approved')}>Approve</button> <button className="link danger" onClick={() => review(r.id,'rejected')}>Reject</button></> : '-'])} />
  </section>;
}

function Payroll({ admin }) {
  const [rows,setRows]=useState([]);
  const [message,setMessage]=useState('');
  async function load(){setRows((await api.payroll()).data)}
  useEffect(()=>{load()},[]);
  async function generate(event){
    event.preventDefault(); const form=new FormData(event.currentTarget);
    try{await api.generatePayroll({employeeId:form.get('employeeId'),year:Number(form.get('year')),month:Number(form.get('month'))});setMessage('Payroll generated');load()}catch(err){setMessage(err.message)}
  }
  return <section>
    {admin && <form className="panel grid-form" onSubmit={generate}><h2>Generate monthly payroll</h2><label>Employee ID<input name="employeeId" required /></label><label>Year<input name="year" type="number" defaultValue={new Date().getFullYear()} /></label><label>Month<input name="month" type="number" min="1" max="12" defaultValue={new Date().getMonth()+1} /></label><button className="primary" type="submit">Generate</button></form>}
    {message&&<div className="alert">{message}</div>}
    <Table headers={['Payslip','Employee','Period','Gross','Deductions','Net','Status']} rows={rows.map(r=>[r.payslip_number||'-',`${r.first_name||''} ${r.last_name||''}`.trim(),`${r.pay_year}-${String(r.pay_month).padStart(2,'0')}`,r.gross_salary,r.deductions,r.net_salary,r.status])}/>
  </section>;
}

function Reports() {
  const [report,setReport]=useState(null);
  useEffect(()=>{api.reports().then(r=>setReport(r.data)).catch(()=>{})},[]);
  if(!report)return <div className="panel">Loading reports...</div>;
  return <section><div className="cards"><Card label="Departments" value={report.employees.length} tone="green"/><Card label="Leave requests" value={report.leave.reduce((n,r)=>n+Number(r.total),0)} tone="gold"/><Card label="Payroll periods" value={report.payroll.length} tone="blue"/></div><div className="panel"><h2>Payroll summary</h2><Table headers={['Period','Gross','Deductions','Net']} rows={report.payroll.map(r=>[`${r.pay_year}-${String(r.pay_month).padStart(2,'0')}`,r.gross,r.deductions,r.net])}/><button className="primary" style={{width:'max-content',marginTop:16}} onClick={() => api.downloadEmployeesCsv().catch(()=>{})}>Download employee CSV</button></div></section>;
}

export default App;

