const GALLERY_BIN_ID = "68fff44343b1c97be985b00e"; 
const GALLERY_API_URL = `https://api.jsonbin.io/v3/b/${GALLERY_BIN_ID}`;
const USER_BIN_ID = "6900254243b1c97be9861fb3";
const USER_API_URL = `https://api.jsonbin.io/v3/b/${USER_BIN_ID}`;
const USER_API_KEY = "YOUR_USER_API_KEY"; 
const ADMINS = ["meowcum"];

let currentUser = null;
const galleryEl = document.getElementById('gallery');
const loginBox = document.getElementById('loginBox');
const uploadBox = document.getElementById('uploadBox');
const nameInput = document.getElementById('nameInput');
const passInput = document.getElementById('passInput');
const loginBtn = document.getElementById('loginBtn');
const signupBtn = document.getElementById('signupBtn');
const addBtn = document.getElementById('addBtn');
const logoutBtn = document.getElementById('logoutBtn');
const userInfo = document.getElementById('userInfo');
const imageUpload = document.getElementById('imageUpload');
const linkInput = document.getElementById('linkInput');
const msgBox = document.getElementById('msg');

function showMsg(text, color = "#0078d7") {
    msgBox.textContent = text;
    msgBox.style.background = color;
    msgBox.style.display = 'block';
    setTimeout(() => msgBox.style.display = 'none', 2000);
}

async function loadGallery() {
    try {
        const res = await fetch(GALLERY_API_URL + "/latest");
        const data = await res.json();
        return data.record.gallery || [];
    } catch (e) {
        console.error(e);
        return [];
    }
}

async function saveGallery(items) {
    await fetch(GALLERY_API_URL, {
        method: "PUT",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({gallery: items})
    });
}

function renderGallery(items) {
    galleryEl.innerHTML = '';
    if(items.length === 0) {
        galleryEl.textContent = "ยังไม่มีรูปภาพหรือลิงก์";
        return;
    }
    items.forEach((item, i) => {
        const card = document.createElement('div');
        card.className = 'card';
        if(item.type === 'image') {
            const img = document.createElement('img');
            img.src = item.data;
            card.appendChild(img);
        } else {
            const a = document.createElement('a');
            a.href = item.data;
            a.target = "_blank";
            a.textContent = item.data;
            card.appendChild(a);
        }
        const uname = document.createElement('div');
        uname.className = 'username';
        uname.textContent = item.user;
        card.appendChild(uname);

        // ✅ ลบได้เฉพาะแอดมินเท่านั้น
        if (currentUser && ADMINS.includes(currentUser.name)) {
            const delBtn = document.createElement('button');
            delBtn.className = 'delete-btn';
            delBtn.textContent = '×';
            delBtn.onclick = async() => {
                if(confirm('ลบรายการนี้ไหม?')) {
                    items.splice(i,1);
                    await saveGallery(items);
                    renderGallery(items);
                    showMsg('ลบสำเร็จ','#ff4d4d');
                }
            };
            card.appendChild(delBtn);
        }
        galleryEl.appendChild(card);
    });
}

async function signupOnline(name, pass) {
    const res = await fetch(USER_API_URL + "/latest", {
        headers: {"X-Master-Key": USER_API_KEY}
    });
    const data = await res.json();
    let users = data.record.users || [];
    if(users.some(u => u.name === name)) throw "ชื่อผู้ใช้นี้มีแล้ว!";
    users.push({name, pass});
    await fetch(USER_API_URL, {
        method: "PUT",
        headers: {"Content-Type":"application/json","X-Master-Key": USER_API_KEY},
        body: JSON.stringify({users})
    });
}

signupBtn.onclick = async () => {
    const name = nameInput.value.trim().toLowerCase();
    const pass = passInput.value.trim();
    if(!name || !pass) return alert("กรุณากรอกชื่อและรหัสผ่าน");
    try {
        await signupOnline(name, pass);
        alert("สมัครสมาชิกสำเร็จ! ล็อกอินได้เลย");
    } catch(err) {
        alert(err);
    }
};

loginBtn.onclick = async () => {
    const name = nameInput.value.trim().toLowerCase();
    const pass = passInput.value.trim();

    try {
        const res = await fetch(USER_API_URL + "/latest", {
            headers: {"X-Master-Key": USER_API_KEY}
        });
        const data = await res.json();
        let users = data.record.users || [];
        let user = users.find(u => u.name === name) || {name, pass};

        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        location.reload();
    } catch(err) {
        alert("เกิดข้อผิดพลาด ลองใหม่อีกครั้ง");
        console.error(err);
    }
};

logoutBtn.onclick = () => {
    localStorage.removeItem('currentUser');
    location.reload();
};

addBtn.onclick = async () => {
    let items = await loadGallery();
    if(imageUpload.files.length > 0) {
        const newImages = await Promise.all([...imageUpload.files].map(file => new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = e => resolve({type:'image',data:e.target.result,user:currentUser.name});
            reader.readAsDataURL(file);
        })));
        items.push(...newImages);
        await saveGallery(items);
        renderGallery(items);
        showMsg('เพิ่มรูปสำเร็จ!');
    } else if(linkInput.value.trim() !== '') {
        try {
            new URL(linkInput.value);
            items.push({type:'link',data:linkInput.value.trim(),user:currentUser.name});
            await saveGallery(items);
            renderGallery(items);
            showMsg('เพิ่มลิงก์สำเร็จ!');
        } catch {
            alert('กรุณาใส่ URL ถูกต้อง');
        }
    } else {
        alert('กรุณาเลือกรูปหรือใส่ URL');
    }
    imageUpload.value = '';
    linkInput.value = '';
};

(async function init() {
    currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if(currentUser) {
        loginBox.style.display = 'none';
        uploadBox.style.display = 'flex';
        userInfo.textContent = `👤 เข้าสู่ระบบเป็น: ${currentUser.name}${ADMINS.includes(currentUser.name)?" (ผู้ดูแล)":""}`;
    }
    const items = await loadGallery();
    renderGallery(items);
})();
