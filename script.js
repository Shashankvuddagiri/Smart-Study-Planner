/* Smart Study Planner — script.js */
(function(){
  'use strict'

  const STORAGE_KEY = 'studyTasks_v1'
  let tasks = []
  let filterMode = 'all'
  let searchQuery = ''
  let sortBy = 'due'

  // Elements
  const form = document.getElementById('task-form')
  const titleInput = document.getElementById('title')
  const descInput = document.getElementById('description')
  const dueInput = document.getElementById('due')
  const prioritySelect = document.getElementById('priority')
  const taskList = document.getElementById('task-list')
  const totalEl = document.getElementById('total')
  const activeEl = document.getElementById('active')
  const completedEl = document.getElementById('completed')
  const searchInput = document.getElementById('search')
  const filters = document.querySelectorAll('.filter')
  const sortSelect = document.getElementById('sort-select')

  // Helpers
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,9) }

  function loadTasks(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY)
      tasks = raw ? JSON.parse(raw) : []
      // initial sample when empty
      if(!tasks || !tasks.length){
        tasks = [
          {id:uid(), title:'Finish cloud devops quiz', description:'Complete the practice questions', due:'', priority:'high', completed:false, createdAt:new Date().toISOString()},
          {id:uid(), title:'Read Chapter 5', description:'Focus on deployment strategies', due:'', priority:'medium', completed:false, createdAt:new Date().toISOString()},
          {id:uid(), title:'Practice Git commands', description:'Branching, merging, stash', due:'', priority:'low', completed:false, createdAt:new Date().toISOString()}
        ]
        saveTasks()
      }
    }catch(e){ tasks = [] }
  }

  function saveTasks(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }

  function addTask(task){
    tasks.push(task)
    saveTasks()
    renderTasks()
  }

  function updateTask(id, updates){
    const i = tasks.findIndex(t => t.id === id)
    if(i === -1) return
    tasks[i] = {...tasks[i], ...updates}
    saveTasks()
    renderTasks()
  }

  function removeTask(id){
    tasks = tasks.filter(t => t.id !== id)
    saveTasks(); renderTasks()
  }

  function toggleComplete(id){
    const t = tasks.find(t => t.id === id)
    if(!t) return
    t.completed = !t.completed
    saveTasks(); renderTasks()
  }

  function formatDate(d){
    if(!d) return ''
    try{ const dt = new Date(d); return dt.toLocaleDateString() }catch(e){ return d }
  }

  function createTaskHTML(task){
    const li = document.createElement('li')
    li.className = 'task-card' + (task.completed ? ' completed' : '')
    li.setAttribute('data-id', task.id)

    li.innerHTML = `
      <div class="task-left">
        <input type="checkbox" ${task.completed ? 'checked' : ''} aria-label="Mark complete" class="task-toggle" />
        <div class="task-content">
          <div class="task-title">${escapeHtml(task.title)}</div>
          ${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ''}
          <div class="task-meta">
            ${task.due ? `<span title="Due date" class="muted">Due: ${formatDate(task.due)}</span>` : ''}
            <span class="tag priority-${task.priority}">${task.priority}</span>
          </div>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn small ghost btn-edit">Edit</button>
        <button class="btn small ghost btn-delete">Delete</button>
      </div>
    `

    // Event listeners
    li.querySelector('.task-toggle').addEventListener('change', () => toggleComplete(task.id))
    li.querySelector('.btn-delete').addEventListener('click', () => {
      if(confirm('Delete this task?')) removeTask(task.id)
    })
    li.querySelector('.btn-edit').addEventListener('click', () => editInline(li, task))

    return li
  }

  function escapeHtml(text){
    const el = document.createElement('div'); el.textContent = text; return el.innerHTML
  }

  function editInline(li, task){
    // Replace content with an inline edit form
    const content = li.querySelector('.task-content')
    const actions = li.querySelector('.task-actions')
    const titleEl = content.querySelector('.task-title')
    const descEl = content.querySelector('.task-desc')
    const metaEl = content.querySelector('.task-meta')

    const form = document.createElement('form')
    form.className = 'inline-edit'
    form.innerHTML = `
      <input name="title" value="${escapeHtml(task.title)}" required />
      <textarea name="desc">${escapeHtml(task.description || '')}</textarea>
      <div class="row"><input type="date" name="due" value="${task.due ? task.due : ''}" /><select name="priority"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
    `
    // set priority value
    form.querySelector('select[name=priority]').value = task.priority

    // replace content
    content.innerHTML = ''
    content.appendChild(form)
    actions.innerHTML = ''
    const saveBtn = document.createElement('button'); saveBtn.className='btn small primary'; saveBtn.textContent='Save'
    const cancelBtn = document.createElement('button'); cancelBtn.className='btn small ghost'; cancelBtn.textContent='Cancel'
    actions.appendChild(saveBtn); actions.appendChild(cancelBtn)

    form.addEventListener('submit', (e) => { e.preventDefault(); saveInline() })
    cancelBtn.addEventListener('click', (e) => { e.preventDefault(); renderTasks() })

    function saveInline(){
      const fd = new FormData(form)
      const updates = { title: fd.get('title').trim(), description: fd.get('desc').trim(), due: fd.get('due') || '', priority: fd.get('priority') }
      if(!updates.title) return alert('Title required')
      updateTask(task.id, updates)
    }
  }

  function renderTasks(){
    // Filter, sort and search
    let visible = tasks.slice()
    if(filterMode === 'active') visible = visible.filter(t => !t.completed)
    if(filterMode === 'completed') visible = visible.filter(t => t.completed)
    if(searchQuery) visible = visible.filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase()) || (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase())))
    if(sortBy === 'due'){
      visible.sort((a,b)=>{ if(!a.due) return 1; if(!b.due) return -1; return new Date(a.due) - new Date(b.due) })
    }else if(sortBy === 'priority'){
      const p = { 'high':0, 'medium':1, 'low':2 }
      visible.sort((a,b)=> p[a.priority]-p[b.priority])
    }

    taskList.innerHTML = ''
    visible.forEach(t => taskList.appendChild(createTaskHTML(t)))
    // counts
    totalEl.textContent = tasks.length
    activeEl.textContent = tasks.filter(t => !t.completed).length
    completedEl.textContent = tasks.filter(t => t.completed).length
  }

  // Form
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const title = titleInput.value.trim()
    if(!title) return
    const task = {
      id: uid(), title, description: descInput.value.trim(), due: dueInput.value || '', priority: prioritySelect.value || 'medium', completed: false, createdAt: new Date().toISOString()
    }
    addTask(task)
    form.reset(); titleInput.focus();
  })

  // Filters
  filters.forEach(b => b.addEventListener('click', () => {
    filters.forEach(x=>x.classList.remove('active'))
    b.classList.add('active')
    filterMode = b.dataset.filter
    renderTasks()
  }))

  searchInput.addEventListener('input', (e) => { searchQuery = e.target.value.trim(); renderTasks() })
  sortSelect.addEventListener('change', (e) => { sortBy = e.target.value; renderTasks() })

  // keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if((e.ctrlKey || e.metaKey) && e.key === 'k'){
      e.preventDefault(); searchInput.focus();
    }
  })

  // init
  document.addEventListener('DOMContentLoaded', () =>{ loadTasks(); renderTasks() })

  // Expose for debug
  window._studyTasks = { load: loadTasks, save: saveTasks, tasks }

})();
