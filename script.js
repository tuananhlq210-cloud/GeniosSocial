import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, doc, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// CẤU HÌNH FIREBASE CỦA BẠN TẠI ĐÂY
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "...",
    appId: "..."
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// 1. TẢI LÊN FIREBASE
document.getElementById('upload-form').onsubmit = async (e) => {
    e.preventDefault();
    const file = document.getElementById('file').files[0];
    const title = document.getElementById('title').value;
    const type = document.getElementById('type').value;
    const desc = document.getElementById('desc').value;
    const btn = document.getElementById('btn-submit');

    btn.disabled = true;
    btn.innerText = "Đang tải...";
    
    // Tải file vào Storage
    const storageRef = ref(storage, 'media/' + Date.now() + "_" + file.name);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed', 
        (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            document.getElementById('progress-bar').classList.remove('hidden');
            document.getElementById('progress-inner').style.width = progress + '%';
        }, 
        (error) => alert("Lỗi: " + error.message), 
        async () => {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            // Lưu thông tin vào Firestore
            await addDoc(collection(db, "posts"), {
                title, type, desc, url: downloadURL, createdAt: new Date()
            });
            btn.disabled = false;
            btn.innerText = "Tải lên Cloud";
            document.getElementById('upload-form').reset();
            document.getElementById('progress-bar').classList.add('hidden');
        }
    );
};

// 2. LẤY DỮ LIỆU VỀ (REALTIME)
onSnapshot(collection(db, "posts"), (snapshot) => {
    const container = document.getElementById('media-container');
    container.innerHTML = "";
    snapshot.forEach((doc) => {
        const data = doc.data();
        const id = doc.id;
        container.innerHTML += `
            <div class="bg-white rounded-lg shadow overflow-hidden border">
                ${data.type === 'Video' ? `<video src="${data.url}" controls class="w-full"></video>` : `<audio src="${data.url}" controls class="w-full mt-4 p-2"></audio>`}
                <div class="p-4">
                    <h4 class="font-bold text-lg">${data.title}</h4>
                    <p class="text-gray-600 text-sm mb-4">${data.desc}</p>
                    <div class="flex space-x-2">
                        <button onclick="editPost('${id}', '${data.title}', '${data.desc}')" class="text-sm bg-blue-100 text-blue-600 px-3 py-1 rounded">Sửa</button>
                        <button onclick="deletePost('${id}')" class="text-sm bg-red-100 text-red-600 px-3 py-1 rounded">Xóa</button>
                    </div>
                </div>
            </div>
        `;
    });
});

// 3. XÓA & SỬA
window.deletePost = async (id) => {
    if(confirm("Bạn có chắc muốn xóa không?")) await deleteDoc(doc(db, "posts", id));
};

let currentEditId = "";
window.editPost = (id, title, desc) => {
    currentEditId = id;
    document.getElementById('edit-title').value = title;
    document.getElementById('edit-desc').value = desc;
    document.getElementById('edit-modal').classList.remove('hidden');
};

document.getElementById('save-edit').onclick = async () => {
    const newTitle = document.getElementById('edit-title').value;
    const newDesc = document.getElementById('edit-desc').value;
    await updateDoc(doc(db, "posts", currentEditId), { title: newTitle, desc: newDesc });
    closeEdit();
};

window.closeEdit = () => document.getElementById('edit-modal').classList.add('hidden');

// 4. QR CODE
new QRCode(document.getElementById("qrcode"), { text: window.location.href, width: 128, height: 128 });
