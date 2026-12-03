import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDownRight, ArrowUpRight, Building2, CircleAlert, LoaderCircle, Plus, RefreshCw, Search, UsersRound, X } from 'lucide-react'
import './styles.css'

const resources = {
	employees: { label: 'Employees', singular: 'employee', icon: UsersRound, description: 'The people who make up your organization.' },
	departments: { label: 'Departments', singular: 'department', icon: Building2, description: 'The teams that keep everything moving.' },
}

async function request(resource, options) {
	const response = await fetch(`/api/${resource}`, options)
	let data
	try {
		data = await response.json()
	} catch {
		throw new Error('The server returned an unexpected response.')
	}
	if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
	return data
}

function initials(name) {
	return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function App() {
	const [active, setActive] = useState('employees')
	const [records, setRecords] = useState({ employees: [], departments: [] })
	const [status, setStatus] = useState({ employees: 'loading', departments: 'loading' })
	const [errors, setErrors] = useState({})
	const [search, setSearch] = useState('')
	const [modal, setModal] = useState(false)
	const [name, setName] = useState('')
	const [saving, setSaving] = useState(false)
	const [formError, setFormError] = useState('')
	const inputRef = useRef(null)

	async function load(resource) {
		setStatus((current) => ({ ...current, [resource]: 'loading' }))
		try {
			const data = await request(resource)
			setRecords((current) => ({ ...current, [resource]: data }))
			setErrors((current) => ({ ...current, [resource]: '' }))
			setStatus((current) => ({ ...current, [resource]: 'ready' }))
		} catch (error) {
			setErrors((current) => ({ ...current, [resource]: error.message === 'Failed to fetch' ? 'Cannot reach the gateway. Check that the services are running.' : error.message }))
			setStatus((current) => ({ ...current, [resource]: 'error' }))
		}
	}

	useEffect(() => {
		load('employees')
		load('departments')
	}, [])

	useEffect(() => {
		if (!modal) return
		inputRef.current?.focus()
		function onKeyDown(event) {
			if (event.key === 'Escape' && !saving) setModal(false)
		}
		window.addEventListener('keydown', onKeyDown)
		return () => window.removeEventListener('keydown', onKeyDown)
	}, [modal, saving])

	function selectResource(resource) {
		setActive(resource)
		setSearch('')
	}

	function openModal() {
		setName('')
		setFormError('')
		setModal(true)
	}

	async function createRecord(event) {
		event.preventDefault()
		const trimmed = name.trim()
		if (!trimmed) {
			setFormError('Please enter a name.')
			return
		}
		setSaving(true)
		setFormError('')
		try {
			await request(active, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: trimmed }) })
			setModal(false)
			setSearch('')
			await load(active)
		} catch (error) {
			setFormError(error.message === 'Failed to fetch' ? 'Cannot reach the gateway. Please try again.' : error.message)
		} finally {
			setSaving(false)
		}
	}

	const current = resources[active]
	const currentRecords = records[active].filter((record) => record.name.toLowerCase().includes(search.trim().toLowerCase()))
	const connected = Object.values(status).every((value) => value === 'ready')
	const hasError = Object.values(status).some((value) => value === 'error')

	return (
		<div className="app-shell">
			<aside className="sidebar">
				<div className="brand"><div className="brand-mark"><span /><span /><span /><span /></div><div><strong>fieldwork<span>.</span></strong><small>PEOPLE OPERATIONS</small></div></div>
				<div className="workspace-label">WORKSPACE <span>01</span></div>
				<nav aria-label="Directory navigation">
					{Object.entries(resources).map(([key, item]) => {
						const Icon = item.icon
						return <button key={key} className={`nav-item ${active === key ? 'active' : ''}`} onClick={() => selectResource(key)} aria-current={active === key ? 'page' : undefined}><Icon size={18} /><span>{item.label}</span><span className="nav-count">{status[key] === 'ready' ? String(records[key].length).padStart(2, '0') : '--'}</span></button>
					})}
				</nav>
				<div className="sidebar-bottom"><div className="connection"><span className={`status-dot ${hasError ? 'error' : connected ? 'online' : ''}`} /><span>{hasError ? 'Connection issue' : connected ? 'All systems online' : 'Connecting...'}</span></div><p>YOUR WORKSPACE<br /><strong>People directory</strong></p></div>
			</aside>

			<main className="main">
				<header className="topbar"><div><span className="breadcrumb-muted">Workspace</span><span className="breadcrumb-separator">/</span><span>Directory</span></div><span className="topbar-label">PEOPLE OPERATIONS</span></header>
				<div className="page-content">
					<div className="page-heading"><div><div className="eyebrow"><span /> YOUR ORGANIZATION</div><h1>People &amp; teams<span>.</span></h1><p>A little more organized, a lot more connected.</p></div><div className="heading-index">DIRECTORY <span> / </span> 001</div></div>

					<section className="overview" aria-label="Directory overview">
						<div className="overview-intro"><span className="section-kicker">AT A GLANCE</span><h2>Your directory,<br />in numbers.</h2><p>A quick look at your organization.</p></div>
						{Object.entries(resources).map(([key, item]) => {
							const Icon = item.icon
							return <button className={`metric ${active === key ? 'selected' : ''}`} key={key} onClick={() => selectResource(key)}><div className="metric-top"><span className={`metric-icon ${key}`}><Icon size={19} /></span><ArrowUpRight size={17} /></div><strong>{status[key] === 'ready' ? String(records[key].length).padStart(2, '0') : '--'}</strong><span className="metric-label">{item.label}</span><span className="metric-foot">VIEW DIRECTORY <ArrowDownRight size={14} /></span></button>
						})}
					</section>

					<section className="directory" aria-labelledby="directory-title">
						<div className="directory-heading"><div><div className="section-kicker">THE DIRECTORY <span>/ 0{active === 'employees' ? '1' : '2'}</span></div><h2 id="directory-title">{current.label}</h2><p>{current.description}</p></div><button className="primary-button" onClick={openModal}><Plus size={18} /> Add {current.singular}</button></div>
						<div className="directory-toolbar"><div className="tabs" role="tablist" aria-label="Directory sections">{Object.entries(resources).map(([key, item]) => <button key={key} role="tab" aria-selected={active === key} className={active === key ? 'selected' : ''} onClick={() => selectResource(key)}>{item.label}<span>{status[key] === 'ready' ? records[key].length : '-'}</span></button>)}</div><div className="tools"><label className="search"><Search size={16} /><span className="sr-only">Search {current.label.toLowerCase()}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name" /></label><button className="icon-button" onClick={() => load(active)} disabled={status[active] === 'loading'} title="Refresh directory" aria-label="Refresh directory"><RefreshCw size={17} /></button></div></div>

						<div className="table-wrap"><table><thead><tr><th>NAME</th><th>RECORD ID</th><th>DIRECTORY</th></tr></thead><tbody>{status[active] === 'ready' && currentRecords.map((record) => <tr key={record.id}><td><div className="person-cell"><span className={`avatar ${active}`}>{initials(record.name)}</span><span>{record.name}</span></div></td><td className="record-id">#{String(record.id).padStart(4, '0')}</td><td><span className="type-label"><span />{current.singular}</span></td></tr>)}</tbody></table>
							{status[active] === 'loading' && <div className="table-state"><LoaderCircle className="spin" size={22} /><strong>Loading {current.label.toLowerCase()}...</strong></div>}
							{status[active] === 'error' && <div className="table-state error-state" role="alert"><CircleAlert size={24} /><strong>Could not load {current.label.toLowerCase()}</strong><p>{errors[active]}</p><button className="text-button" onClick={() => load(active)}>Try again</button></div>}
							{status[active] === 'ready' && currentRecords.length === 0 && <div className="table-state"><span className="empty-icon">{search ? <Search size={22} /> : <current.icon size={22} />}</span><strong>{search ? 'No matching results' : `No ${current.label.toLowerCase()} yet`}</strong><p>{search ? 'Try a different search term.' : `Add your first ${current.singular} to get started.`}</p>{!search && <button className="text-button" onClick={openModal}>Add {current.singular} <ArrowUpRight size={15} /></button>}</div>}
						</div>
						<div className="table-footer"><span>{status[active] === 'ready' ? `${currentRecords.length} ${currentRecords.length === 1 ? 'record' : 'records'}` : 'Directory records'}</span><span>FIELDWORK DIRECTORY</span></div>
					</section>
					<footer className="page-footer"><span>GOOD WORK STARTS WITH GOOD PEOPLE.</span><span>FIELDWORK / DIRECTORY</span></footer>
				</div>
			</main>
			{modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModal(false) }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-top"><span className="section-kicker">NEW RECORD</span><button className="icon-button" onClick={() => setModal(false)} disabled={saving} aria-label="Close" title="Close"><X size={18} /></button></div><h2 id="modal-title">Add {current.singular}<span>.</span></h2><p>Add a name to your {current.label.toLowerCase()} directory.</p><form onSubmit={createRecord}><label htmlFor="record-name">Name</label><input ref={inputRef} id="record-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={active === 'employees' ? 'e.g. Alex Morgan' : 'e.g. Engineering'} maxLength={200} disabled={saving} />{formError && <p className="form-error" role="alert">{formError}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(false)} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving...' : `Add ${current.singular}`}</button></div></form></div></div>}
		</div>
	)
}

createRoot(document.getElementById('root')).render(<App />)