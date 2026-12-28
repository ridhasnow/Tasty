import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import {
  ChevronLeft,
  Gift,
  Heart,
  Camera,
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
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, type Firestore } from 'firebase/firestore'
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

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00216')) return digits.slice(2)
  if (digits.startsWith('216')) return digits
  if (digits.startsWith('0')) return `216${digits.slice(1)}`
  return digits
}

function App() {
  const isAdmin = window.location.pathname.toLowerCase().includes('/admin')
  const configuredAdminPassword = (import.meta.env.VITE_ADMIN_PASSWORD || '').trim()
  const [products, setProducts] = useState<Product[]>(() => readLocal('td-products', seedProducts))
  const [customers, setCustomers] = useState<Customer[]>(() => readLocal('td-customers', []))
  const [drivers, setDrivers] = useState<Driver[]>(() => readLocal('td-drivers', seedDrivers))
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(() => readLocal('td-session', null))
  const [signupOpen, setSignupOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [socialOpen, setSocialOpen] = useState(false)
  const [adminLoggedIn, setAdminLoggedIn] = useState(() => sessionStorage.getItem('td-admin') === 'true')
  const [appError, setAppError] = useState('')
  const [adminTab, setAdminTab] = useState<'menu' | 'customers' | 'drivers'>('menu')
  const [search, setSearch] = useState('')
  const [stampModal, setStampModal] = useState(false)
  const [stampCode, setStampCode] = useState('')
  const [stampMessage, setStampMessage] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  useEffect(() => {
    const firestore = db
    if (!isFirebaseConfigured || !firestore || !currentCustomer) return
    const phoneId = normalizePhone(currentCustomer.phone)
    if (phoneId === currentCustomer.id) return
    async function refreshLegacySession(firestoreInstance: Firestore) {
      try {
        const snapshot = await getDoc(doc(firestoreInstance, 'customers', phoneId))
        if (snapshot.exists()) {
          setCurrentCustomer({ id: snapshot.id, ...snapshot.data() } as Customer)
        } else {
          setCurrentCustomer(null)
          setAppError('الحساب المحفوظ على هذا الجهاز موش موجود في قاعدة البيانات. اعمل حساب جديد.')
        }
      } catch {
        setCurrentCustomer(null)
        setAppError('ما نجّمش نتحقّق من الحساب المحفوظ. جرّب تسجيل الدخول برقم الهاتف.')
      }
    }
    void refreshLegacySession(firestore)
  }, [currentCustomer])

  useEffect(() => {
    if (!isFirebaseConfigured) saveLocal('td-products', products)
  }, [products])

  useEffect(() => {
    if (!isFirebaseConfigured) saveLocal('td-customers', customers)
  }, [customers])

  useEffect(() => {
    if (!isFirebaseConfigured) saveLocal('td-drivers', drivers)
  }, [drivers])

  useEffect(() => {
    saveLocal('td-session', currentCustomer)
  }, [currentCustomer])

  useEffect(() => {
    async function loadPublicCatalog() {
      if (!isFirebaseConfigured || !db) return
      try {
        const [productSnap, driverSnap] = await Promise.all([
          getDocs(collection(db, 'products')),
          getDocs(collection(db, 'drivers')),
        ])
        setProducts(productSnap.empty ? seedProducts : productSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Product)))
        setDrivers(driverSnap.empty ? seedDrivers : driverSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Driver)))
      } catch {
        setAppError('ما نجّمش نحمّل الكاتالوغ. تأكّد من إعدادات Firebase وقواعد Firestore.')
      }
    }
    void loadPublicCatalog()
  }, [])

  useEffect(() => {
    const firestore = db
    async function loadAdminData() {
      if (!adminLoggedIn || !firestore) return
      try {
        const [productSnap, customerSnap, driverSnap] = await Promise.all([
          getDocs(collection(firestore, 'products')),
          getDocs(collection(firestore, 'customers')),
          getDocs(collection(firestore, 'drivers')),
        ])
        if (productSnap.empty) {
          await Promise.all(seedProducts.map((item) => setDoc(doc(firestore, 'products', item.id), item)))
          setProducts(seedProducts)
        } else {
          setProducts(productSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Product)))
        }
        if (driverSnap.empty) {
          await Promise.all(seedDrivers.map((item) => setDoc(doc(firestore, 'drivers', item.id), item)))
          setDrivers(seedDrivers)
        } else {
          setDrivers(driverSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Driver)))
        }
        setCustomers(customerSnap.docs.map((item) => ({ id: item.id, ...item.data() } as Customer)))
      } catch {
        setAppError('ما نجّمش نحمّل بيانات الإدارة. راجع تسجيل الإدارة وقواعد Firestore.')
      }
    }
    void loadAdminData()
  }, [adminLoggedIn])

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
    setAppError('')
    const form = new FormData(event.currentTarget)
    const phone = String(form.get('phone') ?? '').trim()
    const phoneId = normalizePhone(phone)
    if (phoneId.length < 8) {
      setAppError('اكتب رقم هاتف صحيح.')
      return
    }
    const customer: Customer = {
      id: phoneId,
      phone,
      firstName: String(form.get('firstName') ?? '').trim(),
      lastName: String(form.get('lastName') ?? '').trim(),
      birthDate: String(form.get('birthDate') ?? ''),
      stamps: 0,
      createdAt: new Date().toISOString(),
    }
    if (!customer.phone || !customer.firstName || !customer.lastName || !customer.birthDate) return
    try {
      if (isFirebaseConfigured && db) {
        const customerRef = doc(db, 'customers', customer.id)
        if ((await getDoc(customerRef)).exists()) {
          setAppError('الرقم هذا مسجّل قبل. استعمل زر تسجيل الدخول.')
          return
        }
        await setDoc(customerRef, customer)
      } else if (customers.some((item) => normalizePhone(item.phone) === phoneId)) {
        setAppError('الرقم هذا مسجّل قبل. استعمل زر تسجيل الدخول.')
        return
      }
      setCustomers((items) => [...items.filter((item) => item.id !== customer.id), customer])
      setCurrentCustomer(customer)
      setSignupOpen(false)
    } catch {
      setAppError('ما نجّمش نسجّل الحساب. جرّب من جديد بعد ما تتأكّد من اتصال قاعدة البيانات.')
    }
  }

  async function loginCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAppError('')
    const form = new FormData(event.currentTarget)
    const phoneId = normalizePhone(String(form.get('phone') ?? ''))
    if (phoneId.length < 8) {
      setAppError('اكتب رقم الهاتف اللي سجلت بيه.')
      return
    }
    try {
      let customer: Customer | undefined
      if (isFirebaseConfigured && db) {
        const snapshot = await getDoc(doc(db, 'customers', phoneId))
        if (snapshot.exists()) customer = { id: snapshot.id, ...snapshot.data() } as Customer
      } else {
        customer = customers.find((item) => normalizePhone(item.phone) === phoneId)
      }
      if (!customer) {
        setAppError('ما لقيناش حساب بالرقم هذا. اكتب الرقم اللي عملت بيه الحساب.')
        return
      }
      setCurrentCustomer(customer)
      setLoginOpen(false)
    } catch {
      setAppError('ما نجّمش نلقاو الحساب. تأكّد من الاتصال بقاعدة البيانات وعاود.')
    }
  }

  async function stampCustomer() {
    if (!currentCustomer) return
    setAppError('')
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
    try {
      await persistDocument('customers', updated.id, updated)
      setCurrentCustomer(updated)
      setCustomers((items) => items.map((item) => item.id === updated.id ? updated : item))
      setStampMessage(nextStamps === 7 ? 'مبروك! ربحت هدية عشوائية 🎁' : `تمت إضافة نقطة! ${nextStamps}/7`)
      setStampCode('')
    } catch {
      setAppError('ما نجّمش نزيد النقطة. لازم دخول الإدارة يكون مفعّل.')
    }
  }

  async function addProduct() {
    const product: Product = {
      id: crypto.randomUUID(),
      name: 'منتج جديد',
      description: 'وصف لذيذ للمنتج',
      price: 10,
      image: '/dessert-1.svg',
      available: true,
    }
    try {
      await persistDocument('products', product.id, product)
      setProducts((items) => [...items, product])
    } catch {
      setAppError('ما نجّمش نضيف المنتج. تأكّد من دخول الإدارة.')
    }
  }

  async function updateProduct(product: Product, patch: Partial<Product>) {
    const updated = { ...product, ...patch }
    try {
      await persistDocument('products', updated.id, updated)
      setProducts((items) => items.map((item) => item.id === product.id ? updated : item))
    } catch {
      setAppError('ما نجّمش نحفظ التغيير. تأكّد من دخول الإدارة.')
    }
  }

  async function deleteProduct(id: string) {
    try {
      await removeDocument('products', id)
      setProducts((items) => items.filter((item) => item.id !== id))
    } catch {
      setAppError('ما نجّمش نحذف المنتج. تأكّد من دخول الإدارة.')
    }
  }

  async function uploadProductImage(product: Product, file?: File) {
    if (!file) return
    try {
      if (isFirebaseConfigured && storage) {
        const imageRef = ref(storage, `products/${product.id}-${file.name}`)
        await uploadBytes(imageRef, file)
        const url = await getDownloadURL(imageRef)
        await updateProduct(product, { image: url })
      } else {
        const reader = new FileReader()
        reader.onload = () => void updateProduct(product, { image: String(reader.result) })
        reader.readAsDataURL(file)
      }
    } catch {
      setAppError('ما نجّمش نرفع الصورة. تأكّد من دخول الإدارة وإعداد Firebase Storage.')
    }
  }

  async function addDriver() {
    const driver: Driver = { id: crypto.randomUUID(), name: 'عامل جديد', phone: '+216' }
    try {
      await persistDocument('drivers', driver.id, driver)
      setDrivers((items) => [...items, driver])
    } catch {
      setAppError('ما نجّمش نضيف الموصل. تأكّد من دخول الإدارة.')
    }
  }

  async function updateDriver(driver: Driver, patch: Partial<Driver>) {
    const updated = { ...driver, ...patch }
    try {
      await persistDocument('drivers', updated.id, updated)
      setDrivers((items) => items.map((item) => item.id === driver.id ? updated : item))
    } catch {
      setAppError('ما نجّمش نحفظ بيانات الموصل. تأكّد من دخول الإدارة.')
    }
  }

  async function deleteDriver(id: string) {
    try {
      await removeDocument('drivers', id)
      setDrivers((items) => items.filter((item) => item.id !== id))
    } catch {
      setAppError('ما نجّمش نحذف الموصل. تأكّد من دخول الإدارة.')
    }
  }

  async function loginAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAppError('')
    if (!configuredAdminPassword) {
      setAppError('يلزم ضبط VITE_ADMIN_PASSWORD في Render.')
      return
    }
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    if (password !== configuredAdminPassword) {
      setAppError('كلمة السر خاطئة.')
      return
    }
    sessionStorage.setItem('td-admin', 'true')
    setAdminLoggedIn(true)
  }

  if (isAdmin) {
    return (
      <div className="admin-shell">
        {!adminLoggedIn ? (
          <form className="admin-login" onSubmit={loginAdmin}>
            <div className="admin-lock"><ShieldCheck size={38} /></div>
            <p className="eyebrow">Tasty Dalloul</p>
            <h1>دخول الإدارة</h1>
            <input name="password" type="password" placeholder="كلمة السر" required />
            <button type="submit" className="primary-btn">دخول</button>
            {appError && <p className="form-error" role="alert">{appError}</p>}
            <a href="/" className="back-link"><ChevronLeft size={16} /> الرجوع للموقع</a>
          </form>
        ) : (
          <>
            <aside className="admin-sidebar">
              <div className="brand brand-small"><span><img src="/tasty-logo.png" alt="" /></span><strong>Tasty Dalloul</strong></div>
              <nav>
                <button className={adminTab === 'menu' ? 'active' : ''} onClick={() => setAdminTab('menu')}><ShoppingBag size={19} /> الكاتالوغ</button>
                <button className={adminTab === 'customers' ? 'active' : ''} onClick={() => setAdminTab('customers')}><Users size={19} /> الحرفاء</button>
                <button className={adminTab === 'drivers' ? 'active' : ''} onClick={() => setAdminTab('drivers')}><Truck size={19} /> الموصلين</button>
              </nav>
              <button className="logout-btn" onClick={() => { sessionStorage.removeItem('td-admin'); setAdminLoggedIn(false) }}>خروج</button>
            </aside>
            <main className="admin-main">
              {appError && <p className="app-alert" role="alert">{appError}</p>}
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
        <a className="brand" href="/"><span><img src="/tasty-logo.png" alt="" /></span><strong>Tasty Dalloul</strong></a>
        <nav className={mobileMenu ? 'open' : ''}>
          <a href="#catalog" onClick={() => setMobileMenu(false)}>Menu</a>
          <button className="mobile-social-button" onClick={() => { setMobileMenu(false); setSocialOpen(true) }}>صفحاتنا على السوشيال ميديا</button>
          <a className="mobile-contact-button" href="tel:+21625909802" onClick={() => setMobileMenu(false)}>تواصل معنا</a>
          {currentCustomer && <button onClick={() => setStampModal(true)}>Carte fidélité</button>}
        </nav>
        <div className="topbar-actions">
          <button className="booking-pill" onClick={() => setBookingOpen(true)}>
            <Heart size={16} />
            احجز لحفلتك
          </button>
          {currentCustomer ? (
            <>
              <button className="profile-chip" onClick={() => setStampModal(true)}><UserRound size={18} /><span>{currentCustomer.firstName} {currentCustomer.lastName}</span></button>
              <button className="login-pill" onClick={() => setCurrentCustomer(null)}>خروج</button>
            </>
          ) : (
            <>
              <button className="signup-pill" onClick={() => { setAppError(''); setSignupOpen(true) }}>إنشاء حساب</button>
              <button className="login-pill" onClick={() => { setAppError(''); setLoginOpen(true) }}>دخول</button>
            </>
          )}
        </div>
        <button className="menu-button" aria-label="القائمة" onClick={() => setMobileMenu((value) => !value)}><Menu size={22} /></button>
      </header>

      <main>
        {appError && <p className="app-alert customer-alert" role="alert">{appError}</p>}
        <section className="hero">
          <div className="hero-copy">
            <div className="mini-badge"><span>✦</span> نورتونا</div>
            <h1>مرحبا بيكم في<br /><em>Tasty Dalloul</em></h1>
            {!currentCustomer ? (
              <div className="hero-signup">
                <p>إذا معندكش حساب اعمل حساب ومبعد نفرحو بيك 🥰</p>
                <button className="primary-btn" onClick={() => { setAppError(''); setSignupOpen(true) }}>إنشاء الحساب <Heart size={18} /></button>
                <button className="hero-login" onClick={() => { setAppError(''); setLoginOpen(true) }}>عندك حساب؟ ادخل برقمك</button>
              </div>
            ) : (
              <button className="primary-btn" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}>شوف الMenu <ChevronLeft size={18} /></button>
            )}
          </div>
          <div className="hero-art">
            <img className="hero-photo" src="/tasty-shop.jpg" alt="محل Tasty Dalloul" />
            <div className="hero-photo-logo"><img src="/tasty-logo.png" alt="Tasty Dalloul" /></div>
          </div>
        </section>

        <section className="catalog" id="catalog">
          <div className="section-heading">
            <div className="catalog-title"><h2>Menu Tasty Dalloul</h2></div>
            <label className="search-box"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث" /></label>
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

      {bookingOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="booking-modal">
            <button type="button" className="modal-close" aria-label="إغلاق" onClick={() => setBookingOpen(false)}><X size={20} /></button>
            <div className="booking-hero">
              <img src="/event-birthday.jpg" alt="حفلات Tasty Dalloul" />
              <div className="booking-hero-overlay">
                <span className="booking-sparkle">✦</span>
                <p className="eyebrow">لحظات تستحق لمسة Tasty</p>
                <h2>فرحتكم معانا فرحتين</h2>
              </div>
            </div>
            <div className="booking-body">
              <p className="booking-description">
                يمكننا الاهتمام بحفلاتكم الخاصة وتخصيص المكان على ذمتكم لمناسباتكم وأفراحكم، أو توفير كل ما تحتاجونه من منتجاتنا لمناسباتكم.
              </p>
              <p className="booking-description booking-call-text">للحجز والاستفسار اتصلوا على الرقم التالي</p>
              <a className="booking-phone" href="tel:+21625909802" aria-label="الاتصال على 25909802">
                <span className="booking-phone-icon"><Phone size={22} /></span>
                <strong dir="ltr">25909802</strong>
              </a>
              <div className="event-categories">
                <div className="event-category">
                  <img src="/event-birthday.jpg" alt="حفلات عيد ميلاد" />
                  <strong>حفلات عيد ميلاد</strong>
                </div>
                <div className="event-category">
                  <img src="/event-engagement.jpg" alt="حفلات الخطوبة" />
                  <strong>حفلات خطوبة</strong>
                </div>
                <div className="event-category">
                  <img src="/event-khatan.jpg" alt="حفلات الختان" />
                  <strong>حفلات ختان</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {socialOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="social-modal">
            <button type="button" className="modal-close" aria-label="إغلاق" onClick={() => setSocialOpen(false)}><X size={20} /></button>
            <div className="social-modal-icon"><Camera size={30} /></div>
            <p className="eyebrow">تابعونا</p>
            <h2>صفحاتنا على السوشيال ميديا</h2>
            <p>اكتشفوا آخر منتجاتنا، عروضنا وأخبار Tasty Dalloul.</p>
            <a className="social-link instagram-link" href="https://www.instagram.com/tasty_dalloul/" target="_blank" rel="noreferrer">
              <Camera size={21} />
              <span><small>Instagram</small><strong>@tasty_dalloul</strong></span>
              <ChevronLeft size={18} />
            </a>
          </div>
        </div>
      )}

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
            {appError && <p className="form-error" role="alert">{appError}</p>}
          </form>
        </div>
      )}

      {loginOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="signup-modal login-modal" onSubmit={loginCustomer}>
            <button type="button" className="modal-close" aria-label="إغلاق" onClick={() => setLoginOpen(false)}><X size={20} /></button>
            <div className="modal-icon login-icon"><UserRound size={26} /></div>
            <p className="eyebrow">رجعتلنا</p>
            <h2>دخول للحساب</h2>
            <label className="phone-login-label">رقم الهاتف
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+216..." dir="ltr" required />
            </label>
            <button type="submit" className="primary-btn full">دخول للحساب</button>
            {appError && <p className="form-error" role="alert">{appError}</p>}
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
            {appError && <p className="form-error" role="alert">{appError}</p>}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
