// Exercise Plan Management
var exercisesData = null;
var editingExerciseId = null;
var expandedExercises = {};

function initExerciseData() {
    if (!exercisesData) {
        exercisesData = JSON.parse(localStorage.getItem('exercises') || '[]');
    }
}

function saveExerciseData() {
    localStorage.setItem('exercises', JSON.stringify(exercisesData));
}

function showAddExerciseModal() {
    const modal = document.getElementById('exerciseModal');
    if (!modal) return;
    document.getElementById('exerciseName').value = '';
    document.getElementById('exerciseUnit').value = 'kg';
    document.getElementById('exerciseValue').value = '';
    modal.classList.add('show');
}

function closeExerciseModal() {
    const modal = document.getElementById('exerciseModal');
    if (modal) modal.classList.remove('show');
}

function addExercise() {
    initExerciseData();
    const name = document.getElementById('exerciseName').value.trim();
    const unit = document.getElementById('exerciseUnit').value;
    const value = parseFloat(document.getElementById('exerciseValue').value) || 0;
    
    if (!name) {
        alert('Name erforderlich');
        return;
    }
    
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    exercisesData.push({
        id: Date.now(),
        name: name,
        unit: unit,
        monthlyValues: value > 0 ? {[monthKey]: value} : {},
        createdDate: now.toISOString(),
        lastUpdated: now.toISOString()
    });
    
    saveExerciseData();
    renderExercisePlanModal();
    closeExerciseModal();
}

function showEditExerciseModal(id) {
    initExerciseData();
    const exercise = exercisesData.find(e => e.id === id);
    if (!exercise) return;
    
    editingExerciseId = id;
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    document.getElementById('editExerciseName').value = exercise.name;
    document.getElementById('editExerciseUnit').value = exercise.unit;
    document.getElementById('editExerciseValue').value = exercise.monthlyValues[monthKey] || '';
    document.getElementById('editExerciseModal').classList.add('show');
}

function closeEditExerciseModal() {
    document.getElementById('editExerciseModal').classList.remove('show');
    editingExerciseId = null;
}

function saveExerciseEdit() {
    initExerciseData();
    const exercise = exercisesData.find(e => e.id === editingExerciseId);
    if (!exercise) return;
    
    const newName = document.getElementById('editExerciseName').value.trim();
    const newUnit = document.getElementById('editExerciseUnit').value;
    const newValue = parseFloat(document.getElementById('editExerciseValue').value) || 0;
    
    if (!newName) {
        alert('Name erforderlich');
        return;
    }
    
    exercise.name = newName;
    exercise.unit = newUnit;
    exercise.lastUpdated = new Date().toISOString();
    
    if (newValue > 0) {
        const now = new Date();
        const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        exercise.monthlyValues[monthKey] = newValue;
    }
    
    saveExerciseData();
    renderExercisePlanModal();
    closeEditExerciseModal();
}

function deleteExercise(id) {
    initExerciseData();
    if (confirm('Übung löschen?')) {
        exercisesData = exercisesData.filter(e => e.id !== id);
        saveExerciseData();
        renderExercisePlanModal();
    }
}

function toggleExercise(id) {
    expandedExercises[id] = !expandedExercises[id];
    renderExercisePlanModal();
}

function renderExercisePlanModal() {
    initExerciseData();
    const container = document.getElementById('exercisePlanContent');
    if (!container) return;
    
    if (exercisesData.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 20px; color: #8b8b9e;">📈 Noch keine Übungen</div>';
        return;
    }
    
    container.innerHTML = '';
    const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    const now = new Date();
    const year = now.getFullYear();
    
    exercisesData.forEach(ex => {
        const isExp = expandedExercises[ex.id] || false;
        const monthKey = `${year}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const curVal = ex.monthlyValues[monthKey] || '-';
        
        const vals = [];
        for (let i = 0; i < 12; i++) {
            const k = `${year}-${String(i + 1).padStart(2, '0')}`;
            vals.push(ex.monthlyValues[k] || 0);
        }
        
        const nonZero = vals.filter(v => v > 0);
        const maxV = nonZero.length > 0 ? Math.max(...nonZero) : 1;
        const minV = nonZero.length > 0 ? Math.min(...nonZero) : 0;
        
        let progText = '-';
        let progIcon = '-';
        
        if (nonZero.length >= 2) {
            const first = nonZero[0];
            const last = nonZero[nonZero.length - 1];
            const diff = (last - first) / first * 100;
            const rounded = Math.round(diff * 10) / 10;
            
            if (Math.abs(rounded) < 0.1) {
                progText = '0%';
            } else if (rounded > 0) {
                progText = rounded + '%';
                progIcon = '✅';
            } else {
                progText = rounded + '%';
                progIcon = '⚠️';
            }
        }
        
        const bars = vals.map(v => {
            const h = v > 0 ? Math.max((v / maxV) * 100, 8) : 3;
            return `<div style="flex: 1; height: ${h}%; background: linear-gradient(180deg, #ff6b6b, #ff4757); border-radius: 2px; margin: 0 2px;"></div>`;
        }).join('');
        
        const html = `
            <div style="padding: 14px; background: #3f3f3f; border: 2px solid #444444; border-radius: 12px; margin-bottom: 12px;">
                <div style="display: flex; justify-content: space-between; align-items: center; cursor: pointer;" onclick="toggleExercise(${ex.id})">
                    <div style="display: flex; align-items: center; gap: 10px; flex: 1;">
                        <span style="color: #8b8b9e;">${isExp ? '▼' : '▶'}</span>
                        <div>
                            <div style="color: #fff; font-size: 15px; font-weight: 700;">${ex.name}</div>
                            <div style="color: #8b8b9e; font-size: 12px; margin-top: 2px;">${curVal} ${ex.unit}</div>
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button onclick="event.stopPropagation(); showEditExerciseModal(${ex.id})" style="background: #2c2c2c; border: none; color: white; width: 32px; height: 32px; border-radius: 8px; cursor: pointer;">✏️</button>
                        <button onclick="event.stopPropagation(); deleteExercise(${ex.id})" style="background: #2c2c2c; border: none; color: #ff4757; width: 32px; height: 32px; border-radius: 8px; cursor: pointer;">🗑️</button>
                    </div>
                </div>
                ${isExp ? `
                    <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #555;">
                        <div style="display: flex; align-items: flex-end; height: 80px; gap: 2px; background: #1a1a1a; padding: 8px; border-radius: 8px; margin-bottom: 8px;">
                            ${bars}
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(12, 1fr); gap: 2px; font-size: 9px; color: #8b8b9e; margin-bottom: 12px;">
                            ${months.map(m => `<div style="text-align: center;">${m}</div>`).join('')}
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
                            <div style="padding: 10px; background: #383838; border: 2px solid #5c5c5c; border-radius: 8px; text-align: center;">
                                <div style="color: #8b8b9e; font-size: 10px; margin-bottom: 4px;">PROGRESS</div>
                                <div style="color: #fff; font-size: 15px; font-weight: 700;">${progIcon} ${progText}</div>
                            </div>
                            <div style="padding: 10px; background: #383838; border: 2px solid #5c5c5c; border-radius: 8px; text-align: center;">
                                <div style="color: #8b8b9e; font-size: 10px; margin-bottom: 4px;">MAX</div>
                                <div style="color: #fff; font-size: 15px; font-weight: 700;">${maxV}${ex.unit}</div>
                            </div>
                            <div style="padding: 10px; background: #383838; border: 2px solid #5c5c5c; border-radius: 8px; text-align: center;">
                                <div style="color: #8b8b9e; font-size: 10px; margin-bottom: 4px;">MIN</div>
                                <div style="color: #fff; font-size: 15px; font-weight: 700;">${minV > 0 ? minV + ex.unit : '-'}</div>
                            </div>
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
        container.innerHTML += html;
    });
}

function showExercisePlanModal() {
    const modal = document.getElementById('exercisePlanModal');
    if (!modal) return;
    renderExercisePlanModal();
    modal.classList.add('show');
}

function closeExercisePlanModal() {
    const modal = document.getElementById('exercisePlanModal');
    if (modal) modal.classList.remove('show');
}

function toggleExerciseInfo() {
    const content = document.getElementById('exerciseInfoContent');
    const icon = document.querySelector('#exerciseInfoIcon').parentElement.parentElement.querySelector('span:last-child');
    
    if (content && icon) {
        if (content.style.display === 'none') {
            content.style.display = 'block';
            icon.textContent = '▲';
        } else {
            content.style.display = 'none';
            icon.textContent = '▼';
        }
    }
}

initExerciseData();
console.log('✅ exercise-plan.js geladen - var statt let!');