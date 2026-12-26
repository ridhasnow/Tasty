import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import {
  CakeSlice,
  ChevronLeft,
  Coffee,
  Gift,
  Heart,
  Menu,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { db, isFirebaseConfigured, storage } from './firebase'
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import './App.css'

type Product = {
  id: string
  name: string
  description: string
  price: number
  image: string
  available: boolean
}

type Customer = {
  id: string
  phone: string
  firstName: string
  lastName: string
  birthDate: string
  stamps: number
  createdAt: string
}

type Driver = {
  id: string
  name: string
  phone: string
}

const seedProducts: Product[] = [
  { id: '1', name: 'كراب شوكولا', description: 'شوكولا غاناش، كراميل وكراب مقرمش', price: 12, image: '/dessert-1.svg', available: true },
  { id: '2', name: 'كراب بستاشيو', description: 'كريمة بستاشيو وفستق إيطالي', price: 14, image: '/dessert-2.svg', available: true },
  { id: '3', name: 'كوكتال فراولة', description: 'فراولة طازجة، كريمة وفواكه موسمية', price: 11, image: '/dessert-3.svg', available: false },
  { id: '4', name: 'لاتيه كراميل', description: 'إسبريسو، حليب وكراميل منزلي', price: 8, image: '/dessert-4.svg', available: true },
  { id: '5', name: 'تشيزكيك توت', description: 'توت بري، صوص توت وقاعدة بسكويت', price: 13, image: '/dessert-5.svg', available: true },
  { id: '6', name: 'ميلك شيك أوريو', description: 'آيس كريم، أوريو وكريمة مخفوقة', price: 10, image: '/dessert-6.svg', available: true },
]

const seedDrivers: Driver[] = [
  { id: '1', name: 'محمد', phone: '+21622111222' },
  { id: '2', name: 'علي', phone: '+21655123456' },
]

function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function saveLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
}

function App() {
  const isAdmin = window.location.pathname.toLowerCase().includes('/admin')
  const [products, setProducts] = useState<Product[]>(() => readLocal('td-products', seedProducts))
  const [customers, setCustomers] = useState<Customer[]>(() => readLocal('td-customers', []))
  const [drivers, setDrivers] = useState<Driver[]>(() => readLocal('td-drivers', seedDrivers))
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(() => readLocal('td-session', null))
  const [signupOpen, setSignupOpen] = useState(false)
  const [adminLoggedIn, setAdminLoggedIn] = useState(false)
  const [adminTab, setAdminTab] = useState<'menu' | 'customers' | 'drivers'>('menu')
  const [search, setSearch] = useState('')
  const [stampModal, setStampModal] = useState(false)
  const [stampCode, setStampCode] = useState('')
  const [stampMessage, setStampMessage] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    saveLocal('td-products', products)
  }, [products])

  useEffect(() => {
    saveLocal('td-customers', customers)
  }, [customers])

  useEffect(() => {
    saveLocal('td-drivers', drivers)
  }, [drivers])

  useEffect(() => {
    saveLocal('td-session', currentCustomer)
  }, [currentCustomer])

  useEffect(() => {
    async function loadFirebase() {
      if (!isFirebaseConfigured || !db) return
      const [productSnap, customerSnap, driverSnap] = await Promise.all([
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'customers')),
        getDocs(collection(db, 'drivers')),
      ])
      if (!productSnap.empty) setProducts(productSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Product)))
      if (!customerSnap.empty) setCustomers(customerSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Customer)))
      if (!driverSnap.empty) setDrivers(driverSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Driver)))
    }
    loadFirebase()
  }, [])

  async function persistDocument(collectionName: string, id: string, data: object) {
    if (isFirebaseConfigured && db) await setDoc(doc(db, collectionName, id), data)
  }

  async function removeDocument(collectionName: string, id: string) {
    if (isFirebaseConfigured && db) await deleteDoc(doc(db, collectionName, id))
  }

  const filteredProducts = useMemo(
    () => products.filter((product) => product.name.toLowerCase().includes(search.trim().toLowerCase())),
    [products, search],
  )

  async function signup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const customer: Customer = {
      id: crypto.randomUUID(),
      phone: String(form.get('phone') ?? '').trim(),
      firstName: String(form.get('firstName') ?? '').trim(),
      lastName: String(form.get('lastName') ?? '').trim(),
      birthDate: String(form.get('birthDate') ?? ''),
      stamps: 0,
      createdAt: new Date().toISOString(),
    }
    if (!customer.phone || !customer.firstName || !customer.lastName || !customer.birthDate) return
    setCustomers((items) => [...items, customer])
    setCurrentCustomer(customer)
    await persistDocument('customers', customer.id, customer)
    setSignupOpen(false)
  }

  async function stampCustomer() {
    if (!currentCustomer) return
    if (stampCode.trim().toLowerCase() !== 'good') {
      setStampMessage('الكود ما هوش صحيح')
      return
    }
    if (currentCustomer.stamps >= 7) {
      setStampMessage('كملتلول بطاقة التوفّر تع بيك!')
      return
    }
    const nextStamps = currentCustomer.stamps + 1
    const updated = { ...currentCustomer, stamps: nextStamps }
    setCurrentCustomer(updated)
    setCustomers((items) => items.map((item) => item.id === updated.id ? updated : item))
    await persistDocument('customers', updated.id, updated)
    setStampMessage(nextStamps === 7 ? 'مبروك! ربحت هدية عشوائية 🎁' : `تمت إضافة نقطة! ${nextStamps}/7`)
    setStampCode('')
  }

  function addProduct() {
    const product: Product = {
      id: crypto.randomUUID(),
      name: 'منتج جديد',
      description: 'وصف لذيذ للمنتج',
      price: 10,
      image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85',
      available: true,
    }
    setProducts((items) => [...items, product])
  }

  async function updateProduct(product: Product, patch: Partial<Product>) {
    const updated = { ...product, ...patch }
    setProducts((items) => items.map((item) => item.id === product.id ? updated : item))
    await persistDocument('products', updated.id, updated)
  }

  async function deleteProduct(id: string) {
    setProducts((items) => items.filter((item) => item.id !== id))
    await removeDocument('products', id)
  }

  async function uploadProductImage(product: Product, file?: File) {
    if (!file) return
    if (isFirebaseConfigured && storage) {
      const imageRef = ref(storage, `products/${product.id}-${file.name}`)
      await uploadBytes(imageRef, file)
      const url = await getDownloadURL(imageRef)
      await updateProduct(product, { image: url })
    } else {
      const reader = new FileReader()
      reader.onload = () => updateProduct(product, { image: String(reader.result) })
      reader.readAsDataURL(file)
    }
  }

  async function addDriver() {
    const driver: Driver = { id: crypto.randomUUID(), name: 'عامل جديد', phone: '+216' }
    setDrivers((items) => [...items, driver])
  }

  async function updateDriver(driver: Driver, patch: Partial<Driver>) {
    const updated = { ...driver, ...patch }
    setDrivers((items) => items.map((item) => item.id === driver.id ? updated : item))
    await persistDocument('drivers', updated.id, updated)
  }

  async function deleteDriver(id: string) {
    setDrivers((items) => items.filter((item) => item.id !== id))
    await removeDocument('drivers', id)
  }

  if (isAdmin) {
    return (
      <div className="admin-shell">
        {!adminLoggedIn ? (
          <form className="admin-login" onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            const configuredPassword = import.meta.env.VITE_ADMIN_PASSWORD
            if (!configuredPassword) {
              alert('دخول الإدارة التجريبي غير مفعّل. يلزم ضبط كلمة مرور الإدارة.')
            } else if (String(form.get('password')) === configuredPassword) {
              setAdminLoggedIn(true)
            } else {
              alert('كلمة السر خاطئة')
            }
          }}>
            <div className="admin-lock"><ShieldCheck size={38} /></div>
            <p className="eyebrow">Tasty Dalloul</p>
            <h1>دخول الإدارة</h1>
            <input name="password" type="password" placeholder="كلمة السر" required />
            <button type="submit" className="primary-btn">دخول</button>
            <a href="/" className="back-link"><ChevronLeft size={16} /> الرجوع للموقع</a>
          </form>
        ) : (
          <>
            <aside className="admin-sidebar">
              <div className="brand brand-small"><span>TD</span><strong>Tasty Dalloul</strong></div>
              <nav>
                <button className={adminTab === 'menu' ? 'active' : ''} onClick={() => setAdminTab('menu')}><ShoppingBag size={19} /> الكاتالوغ</button>
                <button className={adminTab === 'customers' ? 'active' : ''} onClick={() => setAdminTab('customers')}><Users size={19} /> الحرفاء</button>
                <button className={adminTab === 'drivers' ? 'active' : ''} onClick={() => setAdminTab('drivers')}><Truck size={19} /> الموصلين</button>
              </nav>
              <button className="logout-btn" onClick={() => setAdminLoggedIn(false)}>خروج</button>
            </aside>
            <main className="admin-main">
              <header className="admin-header">
                <div>
                  <p className="eyebrow">لوحة تحكم</p>
                  <h1>{adminTab === 'menu' ? 'الكاتالوغ' : adminTab === 'customers' ? 'الحرفاء' : 'خدمة الموصلين'}</h1>
                </div>
                {adminTab === 'menu' && <button className="primary-btn" onClick={addProduct}><Plus size={18} /> إضافة منتج</button>}
                {adminTab === 'drivers' && <button className="primary-btn" onClick={addDriver}><Plus size={18} /> إضافة موصل</button>}
              </header>

              {adminTab === 'menu' && (
                <div className="admin-products">
                  {products.map((product) => (
                    <article className="admin-product" key={product.id}>
                      <img src={product.image} alt={product.name} />
                      <div className="admin-product-fields">
                        <input aria-label="اسم المنتج" value={product.name} onChange={(event) => updateProduct(product, { name: event.target.value })} />
                        <input aria-label="وصف المنتج" value={product.description} onChange={(event) => updateProduct(product, { description: event.target.value })} />
                        <div className="price-row">
                          <label>السعر <input type="number" min="0" value={product.price} onChange={(event) => updateProduct(product, { price: Number(event.target.value) })} /> د</label>
                          <button className={`availability ${product.available ? 'yes' : 'no'}`} onClick={() => updateProduct(product, { available: !product.available })}>{product.available ? 'متوفر' : 'غير متوفر'}</button>
                        </div>
                        <label className="upload-link">تغيير الصورة <input type="file" accept="image/*" onChange={(event) => uploadProductImage(product, event.target.files?.[0])} /></label>
                      </div>
                      <button className="icon-danger" aria-label="حذف المنتج" onClick={() => deleteProduct(product.id)}><Trash2 size={18} /></button>
                    </article>
                  ))}
                </div>
              )}

              {adminTab === 'customers' && (
                <div className="table-card">
                  <table>
                    <thead><tr><th>الاسم واللقب</th><th>رقم الهاتف</th><th>تاريخ الولادة</th><th>النقاط</th></tr></thead>
                    <tbody>
                      {customers.map((customer) => (
                        <tr key={customer.id}><td>{customer.firstName} {customer.lastName}</td><td dir="ltr">{customer.phone}</td><td>{customer.birthDate}</td><td><span className="points-badge">{customer.stamps}/7</span></td></tr>
                      ))}
                    </tbody>
                  </table>
                  {customers.length === 0 && <div className="empty-state"><Users size={34} /><p>مازال ما عندك حتى حريف</p></div>}
                </div>
              )}

              {adminTab === 'drivers' && (
                <div className="drivers-grid">
                  {drivers.map((driver) => (
                    <article className="driver-card" key={driver.id}>
                      <div className="driver-avatar"><Truck size={22} /></div>
                      <input value={driver.name} aria-label="اسم الموصل" onChange={(event) => updateDriver(driver, { name: event.target.value })} />
                      <input dir="ltr" value={driver.phone} aria-label="رقم الموصل" onChange={(event) => updateDriver(driver, { phone: event.target.value })} />
                      <button className="icon-danger" aria-label="حذف الموصل" onClick={() => deleteDriver(driver.id)}><Trash2 size={18} /></button>
                    </article>
                  ))}
                </div>
              )}
            </main>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="customer-shell">
      <div className="grain" />
      <header className="topbar">
        <a className="brand" href="/"><span>TD</span><strong>Tasty Dalloul</strong></a>
        <nav className={mobileMenu ? 'open' : ''}>
          <a href="#catalog" onClick={() => setMobileMenu(false)}>الكاتالوغ</a>
          {currentCustomer && <button onClick={() => setStampModal(true)}>بطاقة الولاء</button>}
        </nav>
        {currentCustomer ? (
          <button className="profile-chip" onClick={() => setStampModal(true)}><UserRound size={18} /><span>{currentCustomer.firstName} {currentCustomer.lastName}</span></button>
        ) : (
          <button className="signup-pill" onClick={() => setSignupOpen(true)}>إنشاء حساب</button>
        )}
        <button className="menu-button" aria-label="القائمة" onClick={() => setMobileMenu((value) => !value)}><Menu size={22} /></button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="mini-badge"><span>✦</span> متع حلاوتك اليوم</div>
            <h1>مرحبا بيكم في<br /><em>Tasty Dalloul</em></h1>
            <p>كراب طازج، كوكتالات منعشة، وحكاية حلوة كل نهار.</p>
            {!currentCustomer ? (
              <div className="hero-signup">
                <p>إذا معندكش حساب اعمل حساب ومبعد نفرحو بيك 🥰</p>
                <button className="primary-btn" onClick={() => setSignupOpen(true)}>إنشاء الحساب <Heart size={18} /></button>
              </div>
            ) : (
              <button className="primary-btn" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}>شوف الكاتالوغ <ChevronLeft size={18} /></button>
            )}
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="hero-cookie">
              <div className="cookie-center">TD</div>
              <span className="chip chip-one" /><span className="chip chip-two" /><span className="chip chip-three" /><span className="chip chip-four" />
            </div>
            <div className="floating-card card-coffee"><Coffee size={18} /><span>كوفي منعش</span></div>
            <div className="floating-card card-cake"><CakeSlice size={18} /><span>حلو اليوم</span></div>
          </div>
        </section>

        <section className="catalog" id="catalog">
          <div className="section-heading">
            <div><p className="eyebrow">اختياراتنا</p><h2>كاتالوغ لذيذ</h2></div>
            <label className="search-box"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن حلوى..." /></label>
          </div>
          <div className="product-grid">
            {filteredProducts.map((product, index) => (
              <article className="product-card" key={product.id} style={{ '--delay': `${index * 70}ms` } as CSSProperties}>
                <div className="product-image">
                  <img src={product.image} alt={product.name} />
                  <span className={product.available ? 'status available' : 'status unavailable'}>{product.available ? 'متوفر' : 'غير متوفر'}</span>
                </div>
                <div className="product-info">
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <div className="product-footer">
                    <strong>{product.price} <small>د.ت</small></strong>
                    <button disabled={!product.available} onClick={() => document.getElementById('delivery')?.scrollIntoView({ behavior: 'smooth' })}>طلب المنتج <ShoppingBag size={16} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="delivery" id="delivery">
          <div className="delivery-copy">
            <p className="eyebrow">خدمة سريعة</p>
            <h2>كمّل طلبك مع أقرب موصل</h2>
            <p>اختار عامل التوصيل واتصل بيه مباشرة.</p>
          </div>
          <div className="driver-list">
            {drivers.map((driver) => (
              <a className="driver-call" href={`tel:${driver.phone}`} key={driver.id}>
                <span className="phone-pulse"><Phone size={19} /></span>
                <span><small>موصل</small><strong>{driver.name}</strong></span>
                <ChevronLeft size={18} />
              </a>
            ))}
          </div>
        </section>
      </main>

      {signupOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="signup-modal" onSubmit={signup}>
            <button type="button" className="modal-close" aria-label="إغلاق" onClick={() => setSignupOpen(false)}><X size={20} /></button>
            <div className="modal-icon"><UserRound size={26} /></div>
            <p className="eyebrow">نفرحو بيك</p>
            <h2>إنشاء حساب جديد</h2>
            <div className="form-grid">
              <label>الاسم<input name="firstName" placeholder="مثال: إيناس" required /></label>
              <label>اللقب<input name="lastName" placeholder="مثال: الدلولي" required /></label>
              <label>رقم الهاتف<input name="phone" type="tel" placeholder="+216..." dir="ltr" required /></label>
              <label>تاريخ الولادة<input name="birthDate" type="date" required /></label>
            </div>
            <button type="submit" className="primary-btn full">إنشاء الحساب <Heart size={18} /></button>
          </form>
        </div>
      )}

      {stampModal && currentCustomer && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="loyalty-modal">
            <button type="button" className="modal-close" aria-label="إغلاق" onClick={() => setStampModal(false)}><X size={20} /></button>
            <p className="eyebrow">بطاقة الوفاء</p>
            <h2>{currentCustomer.firstName} {currentCustomer.lastName}</h2>
            <p className="loyalty-subtitle">اجمع 7 نقاط واحصل على هدية عشوائية 🎁</p>
            <div className="stamp-grid">
              {[1, 2, 3, 4, 5, 6, 7].map((stamp) => (
                <button
                  key={stamp}
                  className={stamp <= currentCustomer.stamps ? 'stamp active' : 'stamp'}
                  onClick={() => stamp <= currentCustomer.stamps ? null : setStampCode('')}
                  aria-label={`نقطة ${stamp}`}
                >
                  {stamp <= currentCustomer.stamps ? <Gift size={20} /> : '?'}
                </button>
              ))}
            </div>
            <div className="stamp-actions">
              <input value={stampCode} onChange={(event) => setStampCode(event.target.value)} placeholder="أدخل كود صاحب المحل" />
              <button onClick={stampCustomer}>تأكيد</button>
            </div>
            {stampMessage && <p className="stamp-message">{stampMessage}</p>}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
