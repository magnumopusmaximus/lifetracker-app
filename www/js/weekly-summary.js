// Weekly Planner
function showWeeklySummary() {
    const modal = document.getElementById('weeklySummaryModal');
    if (!modal) return;
    
    let weeklyNotes = JSON.parse(localStorage.getItem('weeklyPlanner')) || {
        notes: '',
        weekStart: getWeekStart()
    };
    
    if (weeklyNotes.weekStart !== getWeekStart()) {
        weeklyNotes = {
            notes: '',
            weekStart: getWeekStart()
        };
    }
    
    document.getElementById('weeklySummaryContent').innerHTML = `
        <div class="weekly-planner-container">
            <div class="planner-header">
                <h3>${t('weekPlanning')}</h3>
                <p class="planner-description">${t('weekPlanDesc')}</p>
            </div>
            
            <textarea 
                id="weeklyNotesArea"
                class="weekly-notes-area"
                placeholder="${t('weekPlanPlaceholder')}"
            >${weeklyNotes.notes}</textarea>
            
            <div class="notes-info">
                <span id="charCount">0/2000</span>
            </div>
        </div>
    `;
    
    const textarea = document.getElementById('weeklyNotesArea');
    const charCount = document.getElementById('charCount');
    
    charCount.textContent = `${textarea.value.length}/2000`;
    
    textarea.addEventListener('input', function() {
        charCount.textContent = `${this.value.length}/2000`;
        saveWeeklyNotesAuto(textarea.value);
    });
    
    modal.classList.add('show');
}

function saveWeeklyNotesAuto(notes) {
    const data = {
        notes: notes,
        weekStart: getWeekStart()
    };
    localStorage.setItem('weeklyPlanner', JSON.stringify(data));
}

function getWeekStart() {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const weekStart = new Date(now.setDate(diff));
    return weekStart.toDateString();
}

function closeWeeklySummary() {
    const textarea = document.getElementById('weeklyNotesArea');
    if (textarea) {
        saveWeeklyNotesAuto(textarea.value);
    }
    document.getElementById('weeklySummaryModal').classList.remove('show');
}