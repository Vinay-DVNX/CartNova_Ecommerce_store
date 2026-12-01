const $ = (s) => document.querySelector(s);
let products = [], cart = JSON.parse(localStorage.getItem("cartnova-cart") || "[]"), activeCategory = "All", user = null, authMode = "login";
const money = n => "₹" + Number(n).toLocaleString("en-IN");
const saveCart = () => { localStorage.setItem("cartnova-cart", JSON.stringify(cart)); renderCart(); };
const toast = msg => { const el=$("#toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2300); };
async function api(url, options={}) {
  const res = await fetch(url, {headers:{"Content-Type":"application/json"}, ...options});
  const data = await res.json().catch(()=>({message:"Unexpected server response"}));
  if(!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}
async function loadProducts(){try{products=await api("/api/products");renderProducts();}catch(e){$("#productGrid").innerHTML="<p>Could not load products. Please refresh the page.</p>";}}
function renderProducts(){
  const q=$("#search").value.toLowerCase();
  const list=products.filter(p=>(activeCategory==="All"||p.category===activeCategory)&&(p.name.toLowerCase().includes(q)||p.description.toLowerCase().includes(q)));
  $("#productGrid").innerHTML=list.length?list.map(p=>`<article class="product-card"><div class="product-art" data-details="${p.id}"><span class="tag">${p.category}</span>${p.emoji}</div><div class="product-info"><span class="product-category">${p.category}</span><h3>${p.name}</h3><div class="rating">★ ${p.rating} <span style="color:#a2a59e">· ${p.stock} in stock</span></div><div class="price-row"><span class="price">${money(p.price)}</span><span class="old-price">${money(p.oldPrice)}</span><button class="add-btn" data-add="${p.id}">+ Add</button></div></div></article>`).join(""):"<p>No products found. Try another search.</p>";
}
function renderCart(){
  $("#cartCount").textContent=cart.reduce((s,i)=>s+i.quantity,0);
  const items=cart.map(i=>({...i,product:products.find(p=>p.id===i.productId)})).filter(i=>i.product);
  $("#cartItems").innerHTML=items.length?items.map(i=>`<div class="cart-row"><div class="cart-emoji">${i.product.emoji}</div><div class="cart-detail"><strong>${i.product.name}</strong><small>${money(i.product.price)} each</small><div class="qty"><button data-qty="${i.productId}" data-change="-1">−</button><span>${i.quantity}</span><button data-qty="${i.productId}" data-change="1">+</button><button data-remove="${i.productId}" style="margin-left:auto;border:0;color:#a13f36">Remove</button></div></div></div>`).join(""):"<p class='loading'>Your bag is empty. Add something you love.</p>";
  $("#cartTotal").textContent=money(items.reduce((s,i)=>s+i.product.price*i.quantity,0));
}
function openCart(){ $("#overlay").classList.add("show"); $("#cartDrawer").classList.add("open"); }
function closePanels(){ $("#overlay").classList.remove("show"); $("#cartDrawer").classList.remove("open"); document.querySelectorAll(".modal").forEach(m=>m.classList.remove("show")); }
function showAuth(mode="login"){authMode=mode;$("#authTitle").textContent=mode==="login"?"Sign in":"Create account";$("#authSubmit").textContent=mode==="login"?"Sign in":"Create account";$("#nameField").classList.toggle("hidden",mode==="login");$("#authMessage").textContent="";$("#authForm").reset();$("#authSwitch").innerHTML=mode==="login"?'New here? <button type="button">Create an account</button>':'Already registered? <button type="button">Sign in</button>';$("#overlay").classList.add("show");$("#authModal").classList.add("show");}
function updateAccount(){ $("#accountBtn").textContent=user?`Hi, ${user.name.split(" ")[0]} · Logout`:"Sign in"; }
$("#productGrid").addEventListener("click",e=>{const add=e.target.closest("[data-add]");if(add){const id=Number(add.dataset.add),item=cart.find(i=>i.productId===id);if(item)item.quantity++;else cart.push({productId:id,quantity:1});saveCart();toast("Added to your bag");return;}const details=e.target.closest("[data-details]");if(details){const p=products.find(x=>x.id===Number(details.dataset.details));if(p)toast(`${p.name}: ${p.description}`);}});
$("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;activeCategory=b.dataset.category;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderProducts();});
$("#search").addEventListener("input",renderProducts);
$("#cartBtn").addEventListener("click",openCart);$("#overlay").addEventListener("click",closePanels);document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closePanels));
$("#cartItems").addEventListener("click",e=>{const q=e.target.closest("[data-qty]"),r=e.target.closest("[data-remove]");if(q){const item=cart.find(i=>i.productId===Number(q.dataset.qty));if(item)item.quantity=Math.max(1,item.quantity+Number(q.dataset.change));saveCart();}if(r){cart=cart.filter(i=>i.productId!==Number(r.dataset.remove));saveCart();}});
$("#accountBtn").addEventListener("click",async()=>{if(user){try{await api("/api/logout",{method:"POST"});user=null;updateAccount();toast("You are signed out");}catch(e){toast(e.message);}}else showAuth();});
$("#authSwitch").addEventListener("click",()=>showAuth(authMode==="login"?"register":"login"));
$("#authForm").addEventListener("submit",async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target));try{const data=await api(authMode==="login"?"/api/login":"/api/register",{method:"POST",body:JSON.stringify(body)});user=data.user;updateAccount();closePanels();toast(`Welcome, ${user.name}!`);}catch(err){$("#authMessage").textContent=err.message;}});
$("#checkoutBtn").addEventListener("click",async()=>{if(!cart.length){toast("Your bag is empty");return;}if(!user){closePanels();showAuth();toast("Please sign in before checkout");return;}closePanels();$("#overlay").classList.add("show");$("#checkoutModal").classList.add("show");});
$("#checkoutForm").addEventListener("submit",async e=>{e.preventDefault();const body={...Object.fromEntries(new FormData(e.target)),items:cart};try{const data=await api("/api/orders",{method:"POST",body:JSON.stringify(body)});cart=[];saveCart();closePanels();e.target.reset();await loadProducts();toast(`Order ${data.order.id} placed successfully!`);}catch(err){$("#checkoutMessage").textContent=err.message;}});
(async()=>{await loadProducts();renderCart();try{const data=await api("/api/me");user=data.user;updateAccount();}catch{}})();
