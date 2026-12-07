const $ = id => document.getElementById(id);
let students = [];
const modal = $("modal");
function notice(message=""){ $("notice").textContent = message; }
async function request(url, options={}) {
  const response = await fetch(url, { headers: { "Content-Type":"application/json" }, ...options });
  const data = await response.json().catch(()=>({message:"Unexpected server response"}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
async function loadStudents() {
  try {
    const q = $("search").value.trim();
    students = await request("/api/students?q=" + encodeURIComponent(q));
    render();
  } catch (e) { notice(e.message); $("studentRows").innerHTML = `<tr><td colspan="6" class="empty">Could not load records. Check server connection.</td></tr>`; }
}
function render() {
  $("totalCount").textContent = students.length;
  $("courseCount").textContent = new Set(students.map(s=>s.course)).size;
  if (!students.length) { $("studentRows").innerHTML = '<tr><td colspan="6" class="empty">No students found. Click “Add Student” to create your first record.</td></tr>'; return; }
  $("studentRows").innerHTML = students.map(s => `<tr>
    <td><div class="student-name"><span class="avatar">${escapeHtml(s.name.charAt(0).toUpperCase())}</span>${escapeHtml(s.name)}</div></td>
    <td>${escapeHtml(s.rollNo)}</td><td>${escapeHtml(s.course)}</td><td>${escapeHtml(s.semester)}</td><td class="muted">${escapeHtml(s.email)}</td>
    <td><div class="actions"><button class="action edit" data-edit="${s._id}">Edit</button><button class="action delete" data-delete="${s._id}">Delete</button></div></td>
  </tr>`).join("");
}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function openForm(student=null) {
  $("studentForm").reset(); $("studentId").value = student?._id || "";
  $("formTitle").textContent = student ? "Edit Student" : "Add Student";
  $("saveBtn").textContent = student ? "Update Student" : "Save Student";
  if(student) ["name","rollNo","email","course","semester","phone"].forEach(k=>$(k).value=student[k]||"");
  modal.classList.add("show");
}
function closeForm(){modal.classList.remove("show");}
$("addBtn").addEventListener("click",()=>openForm());
$("closeBtn").addEventListener("click",closeForm);
$("cancelBtn").addEventListener("click",closeForm);
$("search").addEventListener("input",loadStudents);
$("studentForm").addEventListener("submit",async e=>{
  e.preventDefault(); notice("");
  const id=$("studentId").value;
  const body={}; ["name","rollNo","email","course","semester","phone"].forEach(k=>body[k]=$(k).value.trim());
  try {
    await request(id?`/api/students/${id}`:"/api/students",{method:id?"PUT":"POST",body:JSON.stringify(body)});
    closeForm(); await loadStudents();
  } catch(err){notice(err.message);}
});
$("studentRows").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit]"); const del=e.target.closest("[data-delete]");
  if(edit){const s=students.find(x=>x._id===edit.dataset.edit);if(s)openForm(s);}
  if(del && confirm("Delete this student record?")){
    try{await request(`/api/students/${del.dataset.delete}`,{method:"DELETE"});await loadStudents();}
    catch(err){notice(err.message);}
  }
});
loadStudents();
