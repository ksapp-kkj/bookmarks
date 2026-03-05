let data = JSON.parse(localStorage.getItem('myHomeApp')) || { 
    categories: ["Main"], 
    bookmarks: [] 
};
let currentCat = data.categories[0];
let isEditMode = false;
let searchQuery = "";

function render() {
    const screen = document.getElementById('homeScreen');
    const dock = document.getElementById('dock');
    const catSelect = document.getElementById('categorySelect');
    const editBtn = document.getElementById('editModeBtn');

    // 1. フィルタリング
    let filtered = data.bookmarks.filter(b => {
        const matchCat = b.category === currentCat;
        const matchSearch = b.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            b.url.toLowerCase().includes(searchQuery.toLowerCase());
        return searchQuery ? matchSearch : matchCat;
    });

    screen.innerHTML = filtered.map(b => `
        <div class="app-item" data-id="${b.id}">
            <div class="icon">${b.title[0]}</div>
            <div class="info-text">
                <a href="${isEditMode ? 'javascript:void(0)' : b.url}" target="${isEditMode ? '' : '_blank'}" style="text-decoration:none; color:inherit;">
                    <div class="app-name">${b.title}</div>
                    <div class="app-url">${b.url.replace(/^https?:\/\//, '')}</div>
                </a>
            </div>
            <button class="delete-btn" onclick="deleteLink(${b.id})">削除</button>
        </div>
    `).join('');

    document.body.classList.toggle('edit-mode', isEditMode);
    editBtn.innerText = isEditMode ? "完了" : "編集";

    // 2. ドック描画
    dock.innerHTML = data.categories.map(cat => `
        <div class="dock-item ${cat === currentCat ? 'active' : ''}" data-cat="${cat}" onclick="switchCat('${cat}')">
            ${cat}
            <button class="cat-delete-btn" onclick="deleteCategory(event, '${cat}')">削除</button>
        </div>
    `).join('');

    catSelect.innerHTML = data.categories.map(cat => `<option value="${cat}" ${cat === currentCat ? 'selected' : ''}>${cat}</option>`).join('');
    
    // 重要：ドックを描画し直すたびに、各ドック項目をドロップ先として再設定する
    setupDockSortable();
    
    localStorage.setItem('myHomeApp', JSON.stringify(data));
}

// ドックの各項目をドロップ可能にする関数
function setupDockSortable() {
    const dockItems = document.querySelectorAll('.dock-item');
    dockItems.forEach(item => {
        Sortable.create(item, {
            group: 'shared', // 移動元と同じグループ名
            onAdd: function (evt) {
                const targetCat = item.getAttribute('data-cat');
                const bookmarkId = Number(evt.item.dataset.id);
                
                // データのカテゴリを更新
                const bookmark = data.bookmarks.find(b => b.id === bookmarkId);
                if (bookmark) {
                    bookmark.category = targetCat;
                }
                
                // HTML要素は一度消してrenderに任せる
                evt.item.parentNode.removeChild(evt.item);
                render();
            }
        });
    });
}

window.onload = function() {
    // 検索・追加・作成ボタン（既存通り）
    document.getElementById('searchInput').oninput = function(e) {
        searchQuery = e.target.value;
        render();
    };

    document.getElementById('addBtn').onclick = function() {
        const t = document.getElementById('title'), u = document.getElementById('url'), s = document.getElementById('categorySelect');
        if (t.value && u.value) {
            let finalUrl = u.value.startsWith('http') ? u.value : 'https://' + u.value;
            data.bookmarks.push({ id: Date.now(), title: t.value, url: finalUrl, category: s.value });
            t.value = ''; u.value = ''; render();
        }
    };

    document.getElementById('addCatBtn').onclick = function() {
        const c = document.getElementById('newCat');
        if (c.value && !data.categories.includes(c.value)) {
            data.categories.push(c.value);
            c.value = ''; render();
        }
    };

    document.getElementById('editModeBtn').onclick = function() { 
        isEditMode = !isEditMode; 
        render(); 
    };

    // ブックマークの移動元（HomeScreen）の設定
    Sortable.create(document.getElementById('homeScreen'), {
        group: 'shared',
        animation: 150,
        onEnd: function (evt) {
            // カテゴリ移動ではなく、同一カテゴリ内での並び替えの場合
            if (evt.to === evt.from) {
                const newOrderIds = Array.from(document.querySelectorAll('.app-item')).map(item => Number(item.dataset.id));
                const others = data.bookmarks.filter(b => b.category !== currentCat);
                const sortedCurrent = newOrderIds.map(id => data.bookmarks.find(b => b.id === id));
                data.bookmarks = [...others, ...sortedCurrent];
                localStorage.setItem('myHomeApp', JSON.stringify(data));
            }
        }
    });

    // ドック（カテゴリ名）自体の並び替え設定
    Sortable.create(document.getElementById('dock'), {
        animation: 150,
        draggable: '.dock-item',
        filter: '.cat-delete-btn', // 削除ボタンは掴めないように
        onEnd: function() {
            data.categories = Array.from(document.getElementById('dock').querySelectorAll('.dock-item')).map(item => {
                return item.childNodes[0].textContent.trim();
            });
            localStorage.setItem('myHomeApp', JSON.stringify(data));
            render();
        }
    });

    render();
};

window.switchCat = function(cat) { 
    if(isEditMode) return; 
    searchQuery = ""; 
    document.getElementById('searchInput').value = ""; 
    currentCat = cat; 
    render(); 
};

window.deleteLink = function(id) { 
    if (confirm('削除しますか？')) { 
        data.bookmarks = data.bookmarks.filter(b => b.id !== id); 
        render(); 
    } 
};

window.deleteCategory = function(event, catName) {
    event.stopPropagation();
    if (data.categories.length <= 1) return;
    if (confirm(`カテゴリ「${catName}」を削除しますか？`)) {
        data.bookmarks = data.bookmarks.filter(b => b.category !== catName);
        data.categories = data.categories.filter(c => c !== catName);
        if (currentCat === catName) currentCat = data.categories[0];
        render();
    }
};