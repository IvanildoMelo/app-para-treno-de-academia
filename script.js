document.addEventListener('DOMContentLoaded', () => {
    // --- Filtro Global de Entrada ---
    // Garante que vírgulas sejam trocadas por pontos em todos os campos automaticamente
    document.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', (e) => {
            if (typeof e.target.value === 'string' && e.target.value.includes(',')) {
                e.target.value = e.target.value.replace(',', '.');
            }
        });
    });

    // --- "Banco de Dados" Local ---
    // Centralizamos a persistência para facilitar manutenção futura
    const AppDB = {
        PROFILE: 'userProfile',

        // Gera uma chave única para os treinos baseada no perfil atual
        getWorkoutKey() {
            const profile = this.load(this.PROFILE) || {};
            const id = `${profile['user-name'] || 'default'}-${profile['user-surname'] || 'user'}`.toLowerCase().replace(/\s+/g, '');
            return `workouts_${id}`;
        },

        save(key, data) {
            localStorage.setItem(key, JSON.stringify(data));
        },

        load(key) {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        }
    };

    // Elementos do Treino
    const gymForm = document.getElementById('gym-form');
    const workoutList = document.getElementById('workout-list');
    const clearBtn = document.getElementById('clear-all');

    // --- Lógica de Treinos ---
    let workouts = AppDB.load(AppDB.getWorkoutKey()) || [];

    function renderWorkouts() {
        workoutList.innerHTML = '';
        workouts.forEach((workout, index) => {
            const li = document.createElement('li');
            li.className = 'workout-item';
            li.innerHTML = `
                <div class="workout-info">
                    <h3>${workout.exercise}</h3>
                    <p>${workout.sets} séries × ${workout.reps} reps — <strong>${workout.weight}kg</strong></p>
                </div>
                <button class="delete-btn" data-index="${index}" aria-label="Excluir exercício">✕</button>
            `;
            workoutList.appendChild(li);
        });
    }

    // Adicionar novo treino
    gymForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const newWorkout = {
            exercise: document.getElementById('exercise').value,
            sets: document.getElementById('sets').value,
            reps: document.getElementById('reps').value,
            weight: document.getElementById('weight').value
        };

        workouts.push(newWorkout);
        saveAndRender();
        gymForm.reset();
    });

    // Deletar um treino usando delegação de evento
    workoutList.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-btn')) {
            const index = e.target.getAttribute('data-index');
            workouts.splice(index, 1);
            saveAndRender();
        }
    });

    // Limpar tudo
    clearBtn.addEventListener('click', () => {
        if(confirm('Deseja apagar todo o histórico?')) {
            workouts = [];
            saveAndRender();
        }
    });

    function saveAndRender() {
        AppDB.save(AppDB.getWorkoutKey(), workouts);
        renderWorkouts();
    }

    // --- Lógica do IMC ---
    const btnBmi = document.getElementById('btn-bmi');
    const bmiResult = document.getElementById('bmi-result');

    btnBmi.addEventListener('click', () => {
        const weight = parseFloat(document.getElementById('bmi-weight').value);
        const height = parseFloat(document.getElementById('bmi-height').value) / 100; // Converte cm para metros para o cálculo

        if (weight > 0 && height > 0) {
            const imc = (weight / (height * height)).toFixed(2);
            let category = '';

            if (imc < 18.5) category = 'Abaixo do peso';
            else if (imc < 25) category = 'Normal';
            else if (imc < 30) category = 'Sobrepeso';
            else category = 'Obesidade';

            bmiResult.innerHTML = `Seu IMC é ${imc} (${category})`;
        } else {
            bmiResult.innerHTML = 'Preencha os valores corretamente.';
        }
    });

    // --- Lógica do Calendário ---
    function renderCalendar() {
        const grid = document.getElementById('calendar-grid');
        const monthYearLabel = document.getElementById('calendar-month-year');
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();

        const firstDay = new Date(year, month, 1).getDay();
        const lastDate = new Date(year, month + 1, 0).getDate();
        
        const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", 
                            "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        
        monthYearLabel.innerText = `${monthNames[month]} ${year}`;
        grid.innerHTML = '';

        // Espaços vazios
        for (let i = 0; i < firstDay; i++) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'calendar-day--empty';
            grid.appendChild(emptyDiv);
        }

        // Dias do mês
        for (let day = 1; day <= lastDate; day++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'calendar-day';
            if (day === now.getDate()) dayDiv.classList.add('calendar-day--today');
            dayDiv.innerText = day;
            grid.appendChild(dayDiv);
        }
    }

    // --- Lógica de Persistência do Perfil ---
    const profileFields = ['user-name', 'user-surname', 'user-age', 'user-height', 'user-weight', 'user-sex']; // IDs dos campos do perfil
    let userProfile = {}; // Objeto para armazenar os dados do perfil em memória
    const saveProfileBtn = document.getElementById('save-profile-btn');

    function loadProfile() {
        const userProfileData = AppDB.load(AppDB.PROFILE);
        if (userProfileData) {
            userProfile = userProfileData;
            profileFields.forEach(fieldId => {
                const inputElement = document.getElementById(fieldId);
                if (inputElement && userProfile[fieldId]) {
                    inputElement.value = userProfile[fieldId];
                }
            });
            renderProfileHistory();
        }
    }

    // Atualiza o objeto userProfile em memória
    function updateProfileField(e) {
        if (e.target.id && profileFields.includes(e.target.id)) {
            // Garante a conversão de vírgula para ponto também na memória do perfil
            if (typeof e.target.value === 'string') {
                e.target.value = e.target.value.replace(',', '.');
            }
            userProfile[e.target.id] = e.target.value;
        }
    }

    function renderProfileHistory() {
        const historyDiv = document.getElementById('profile-history');
        if (!userProfile.history || userProfile.history.length === 0) {
            historyDiv.innerHTML = '';
            return;
        }
        
        let html = '<h3 style="font-size: 0.9rem; margin-top: 15px;">Evolução:</h3><ul style="font-size: 0.8rem; color: var(--text-secondary); list-style: none; padding: 0;">';
        userProfile.history.slice().reverse().forEach((entry, index) => {
            const actualIndex = userProfile.history.length - 1 - index;
            html += `<li style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid #333; padding-bottom: 4px;">
                <span>${entry.date} - <strong>${entry.name}</strong>: ${entry.weight}kg | ${entry.height}cm | IMC: ${entry.bmi || '--'}</span>
                <button class="delete-history-item" data-index="${actualIndex}" style="background:none; border:none; color:var(--danger); cursor:pointer; font-size: 0.7rem;">[Excluir]</button>
            </li>`;
        });
        html += '</ul>';
        historyDiv.innerHTML = html;
    }

    // Salva o objeto userProfile no localStorage
    function saveProfileToLocalStorage() {
        const h = parseFloat(userProfile['user-height']) / 100;
        const w = parseFloat(userProfile['user-weight']);
        const imcCalculated = (h > 0 && w > 0) ? (w / (h * h)).toFixed(2) : "--";

        // Adiciona ao histórico antes de salvar
        userProfile.history = userProfile.history || [];
        userProfile.history.push({
            date: new Date().toLocaleDateString('pt-BR'),
            name: userProfile['user-name'],
            surname: userProfile['user-surname'],
            age: userProfile['user-age'],
            weight: userProfile['user-weight'],
            height: userProfile['user-height'],
            sex: userProfile['user-sex'],
            bmi: imcCalculated
        });

        AppDB.save(AppDB.PROFILE, userProfile);
        workouts = AppDB.load(AppDB.getWorkoutKey()) || [];
        renderWorkouts();
        renderProfileHistory();
        alert(`Perfil de ${userProfile['user-name'] || 'Usuário'} salvo! Treinos carregados.`);
    }

    // Adiciona listeners para atualizar o objeto userProfile em tempo real
    profileFields.forEach(fieldId => {
        const inputElement = document.getElementById(fieldId);
        if (inputElement) {
            inputElement.addEventListener('input', updateProfileField);
        }
    });

    // Listener para o botão "Gravar Dados"
    saveProfileBtn.addEventListener('click', saveProfileToLocalStorage);

    // Listener para limpar histórico do perfil
    const clearProfileHistoryBtn = document.getElementById('clear-profile-history-btn');
    clearProfileHistoryBtn.addEventListener('click', () => {
        if (confirm('Deseja apagar todo o histórico de evolução do seu perfil?')) {
            userProfile.history = [];
            AppDB.save(AppDB.PROFILE, userProfile);
            renderProfileHistory();
        }
    });

    // Delegação de evento para remover item específico do histórico de evolução
    document.getElementById('profile-history').addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-history-item')) {
            const index = parseInt(e.target.getAttribute('data-index'));
            userProfile.history.splice(index, 1);
            AppDB.save(AppDB.PROFILE, userProfile);
            renderProfileHistory();
        }
    });

    // Elementos do Menu
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const closeMenuBtn = document.getElementById('close-menu-btn');

    // --- Lógica do Menu Sanduíche ---
    hamburgerBtn.addEventListener('click', () => {
        mobileMenu.classList.add('is-open');
    });

    closeMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.remove('is-open');
    });

    // Fechar menu ao clicar em um link (opcional, mas melhora UX)
    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            mobileMenu.classList.remove('is-open');
        });
    });

    // --- Inicialização ---
    loadProfile(); // Carrega o perfil ao iniciar
    renderWorkouts(); // Renderiza os treinos
    renderCalendar(); // Renderiza o calendário
});
