'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import ToastNotification from '@/components/common/ToastNotification';
import Navbar from '@/components/layout/Navbar';
import FyvoraEntranceLoader from '@/components/loaders/FyvoraEntranceLoader';
import FyvoraLoader from '@/components/loaders/FyvoraLoader';
import FloatingCartButton from '@/components/store/FloatingCartButton';

// Code-split overlays, modals & footer so they only load JS when rendered
const Footer = dynamic(() => import('@/components/layout/Footer'));
const AuthModal = dynamic(() => import('@/components/modals/AuthModal'));
const SetPasswordModal = dynamic(() => import('@/components/modals/SetPasswordModal'));
const MessageFreelancerModal = dynamic(
  () => import('@/components/modals/MessageFreelancerModal')
);
const ShoppingBagDrawer = dynamic(
  () => import('@/components/store/ShoppingBagDrawer')
);
import {
  CATEGORIES,
  CUSTOM_TEMPLATE_CATEGORIES,
  STREAM_OPTIONS,
  findStoreCategory,
  getBranchOptionsForStream,
  getYearOptionsForStream,
} from '@/data/categories';
import { SEED_FREELANCERS } from '@/data/freelancers';
import { useDraggableCart } from '@/hooks/useDraggableCart';
import { useEscapeKey, useOutsideDismiss } from '@/hooks/useOutsideDismiss';
import { useScrolled } from '@/hooks/useScrolled';
import {
  loadJsonStorage,
  purgeTemporaryStorageOnce,
  saveJsonStorage,
  saveRegisteredUserRecord,
} from '@/lib/storage';
import { apiRequest } from '@/lib/apiClient';
import { connectSocket, disconnectSocket } from '@/lib/socketClient';
import { getProductUrl } from '@/lib/catalogService';
import { startSupabaseGoogleLogin } from '@/lib/supabaseAuth';
import {
  DEFAULT_USER_ORGANIZATION,
  buildFreelancerProfile,
  computeStudentYearLabel,
  formatExperienceLabel,
  isValidLinkedInUrl,
  isValidTelegramUrl,
  formatStudentName,
  getFreelancerCustomMeta,
  getFreelancerDomainOption,
  parseHostelInfo,
} from '@/utils/freelancer';
import {
  triggerProductZipDownload,
  triggerProjectZipDownload,
} from '@/utils/zipBuilder';

const FyvoraContext = createContext(null);

export function useFyvora() {
  const ctx = useContext(FyvoraContext);
  if (!ctx) {
    throw new Error('useFyvora must be used within FyvoraProvider');
  }
  return ctx;
}

export function FyvoraProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const isScrolled = useScrolled(36);

  // Header & Menu State
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  // Wishlist & Catalog (loaded live from PostgreSQL)
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [wishlistedProducts, setWishlistedProducts] = useState({});
  const [wishlistItems, setWishlistItems] = useState([]);
  const [heroQuery, setHeroQuery] = useState('');

  // Cart, Purchases & Shopping Bag State
  const [cart, setCart] = useState([]);
  const [purchasedByUser, setPurchasedByUser] = useState({});
  const [libraryItems, setLibraryItems] = useState([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const {
    cartPos,
    isDraggingCart,
    floatingCartRef,
    handleFloatingCartPointerDown,
    handleFloatingCartClick,
  } = useDraggableCart(() => setBagOpen(true));

  // Interactive Campus State & Modals
  const [freelancers, setFreelancers] = useState([]);
  const [freelancersLoading, setFreelancersLoading] = useState(true);
  const [freelancersLoadingMore, setFreelancersLoadingMore] = useState(false);
  const [freelancersTotal, setFreelancersTotal] = useState(0);
  const [freelancersHasMore, setFreelancersHasMore] = useState(false);
  const [productCategoryCounts, setProductCategoryCounts] = useState(null);
  const [freelancerCategoryCounts, setFreelancerCategoryCounts] = useState(null);
  const freelancersLoadingMoreRef = useRef(false);
  const [reviews, setReviews] = useState([]);
  const [myRatingsByProject, setMyRatingsByProject] = useState({});
  const [myRatingsByFreelancer, setMyRatingsByFreelancer] = useState({});
  const [myProductRatings, setMyProductRatings] = useState({});
  const [myFeedback, setMyFeedback] = useState(null);
  const [selectedFreelancer, setSelectedFreelancer] = useState(null);
  const [hireTitle, setHireTitle] = useState('');
  const [hireMessage, setHireMessage] = useState('');
  const [freelancerRequests, setFreelancerRequests] = useState([]);
  const [myProjectsByUser, setMyProjectsByUser] = useState({});
  const [seenMenuBadges, setSeenMenuBadges] = useState({
    myProjects: [],
    workspace: {},
  });

  // Auth & Account State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [setPasswordModalOpen, setSetPasswordModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const [authModalRedirect, setAuthModalRedirect] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [registeredUsers, setRegisteredUsers] = useState({});
  const [currentUser, setCurrentUser] = useState(null);
  const [authForm, setAuthForm] = useState({
    email: '',
    password: '',
  });
  const [studentSaving, setStudentSaving] = useState(false);
  const [accountDeleting, setAccountDeleting] = useState(false);
  const [studentForm, setStudentForm] = useState({
    isStudent: null,
    name: '',
    stream: 'B.Tech',
    customStream: '',
    college: '',
    branch: 'Computer Science and Engineering (CSE)',
    customBranch: '',
    year: '1st Year',
    customYear: '',
    admissionYear: '',
    passoutYear: '',
    organizationName: '',
    yearsOfExperience: '',
  });
  const [freelancerSaving, setFreelancerSaving] = useState(false);
  const [freelancerForm, setFreelancerForm] = useState({
    hasStudentId: false,
    studentIdPreviewUrl: '',
    govtIdType: 'Aadhaar',
    roleCount: 1,
    roleEntries: [{ domain: '', role: '', bio: '', thumbnailUrl: '', services: [] }],
    role: '',
    domain: '',
    specialistIn: '',
    customCoreSkills: [],
    portfolioUrl: '',
    telegramUrl: '',
    linkedinUrl: '',
    avatar: '',
    thumbnail: '',
    status: 'On Campus',
    responseTime: '~15m',
    startingPrice: '99',
    bio: '',
    skills: ['', '', '', '', ''],
    workExperiences: [],
  });
  const [domainSelectOpen, setDomainSelectOpen] = useState(false);
  const [specialistSelectOpen, setSpecialistSelectOpen] = useState(false);
  const domainSelectRef = useRef(null);
  const specialistSelectRef = useRef(null);

  // Boot Entrance Splash, Route Loader & Toast
  const [isBootLoading, setIsBootLoading] = useState(true);
  const [isBootExiting, setIsBootExiting] = useState(false);
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const routeSafetyTimerRef = useRef(null);
  const routeHideTimerRef = useRef(null);
  const [toastState, setToastState] = useState(null);
  const toastSeqRef = useRef(0);

  const showToast = useCallback((message) => {
    if (!message) {
      setToastState(null);
      return;
    }
    toastSeqRef.current += 1;
    setToastState({ id: toastSeqRef.current, message });
  }, []);

  const refreshStoreProducts = useCallback(async () => {
    try {
      const res = await apiRequest('/products?limit=10&offset=0', {
        skipAuthRefresh: true,
      });
      const dbList = Array.isArray(res?.data?.products)
        ? res.data.products
        : [];
      setProducts(dbList);
      if (res?.data?.counts && typeof res.data.counts === 'object') {
        setProductCategoryCounts(res.data.counts);
      }
      return dbList;
    } catch {
      return null;
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadMoreHomeFreelancers = useCallback(async () => {
    if (freelancersLoadingMoreRef.current || !freelancersHasMore) return;
    freelancersLoadingMoreRef.current = true;
    setFreelancersLoadingMore(true);
    try {
      const nextOffset = freelancers.length;
      const res = await apiRequest(
        `/freelancers?limit=10&offset=${nextOffset}`,
        { skipAuthRefresh: true }
      );
      const batch = Array.isArray(res?.data?.freelancers)
        ? res.data.freelancers
        : [];
      const pag = res?.data?.pagination;
      setFreelancers((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        batch.forEach((item) => {
          if (item && !seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        });
        return merged;
      });
      if (res?.data?.counts && typeof res.data.counts === 'object') {
        setFreelancerCategoryCounts(res.data.counts);
      }
      if (pag) {
        setFreelancersTotal(Number(pag.total || 0));
        setFreelancersHasMore(Boolean(pag.hasMore));
      } else {
        setFreelancersHasMore(false);
      }
    } catch {
      // Leave current list intact if next batch fails
    } finally {
      freelancersLoadingMoreRef.current = false;
      setFreelancersLoadingMore(false);
    }
  }, [freelancers.length, freelancersHasMore]);

  useEffect(() => {
    if (!toastState) return;
    const t = setTimeout(() => setToastState(null), 3200);
    return () => clearTimeout(t);
  }, [toastState]);

  const clearActiveUserSessionState = () => {
    disconnectSocket();
    setCurrentUser(null);
    saveJsonStorage('fyvora_current_user', null);
    setCart([]);
    setLibraryItems([]);
    setFreelancerRequests([]);
    setWishlistedProducts({});
    setWishlistItems([]);
    saveJsonStorage('fyvora_wishlist', {});
    setCheckoutOrder(null);
    setPromoInput('');
    setPromoApplied(false);
    setBagOpen(false);
    setMyFeedback(null);
    setMyRatingsByProject({});
    setMyRatingsByFreelancer({});
    setMyProductRatings({});
    setSelectedFreelancer(null);
    setHireTitle('');
    setHireMessage('');
    setSetPasswordModalOpen(false);
    setStudentForm({
      isStudent: null,
      name: '',
      stream: 'B.Tech',
      customStream: '',
      college: '',
      branch: 'Computer Science and Engineering (CSE)',
      customBranch: '',
      year: '1st Year',
      customYear: '',
    });
    setFreelancerForm({
      hasStudentId: false,
      studentIdPreviewUrl: '',
      roleCount: 1,
      roleEntries: [{ domain: '', role: '', bio: '', thumbnailUrl: '', services: [] }],
      role: '',
      domain: '',
      specialistIn: '',
      customCoreSkills: [],
      portfolioUrl: '',
      telegramUrl: '',
      linkedinUrl: '',
      avatar: '',
      thumbnail: '',
      status: 'On Campus',
      responseTime: '~15m',
      startingPrice: '99',
      bio: '',
      skills: ['', '', '', '', ''],
      workExperiences: [],
    });
  };

  // Hydrate persisted users, active session, cart & custom freelancers on mount
  useEffect(() => {
    purgeTemporaryStorageOnce();

    // Remove legacy shared global cart/wishlist keys so items can never leak across accounts
    try {
      window.localStorage.removeItem('fyvora_cart');
      window.localStorage.removeItem('fyvora_wishlist');
    } catch {
      // Ignore storage errors
    }

    const storedUsers = loadJsonStorage('fyvora_registered_users', {});
    if (storedUsers && typeof storedUsers === 'object') {
      setRegisteredUsers(storedUsers);
    }

    const storedCurrentUser = loadJsonStorage('fyvora_current_user', null);
    const initialEmail =
      storedCurrentUser && typeof storedCurrentUser === 'object'
        ? String(storedCurrentUser.email || '').trim().toLowerCase()
        : '';

    if (storedCurrentUser && typeof storedCurrentUser === 'object') {
      setCurrentUser(storedCurrentUser);
    }

    // Only revalidate HttpOnly cookie session when a backend session exists locally
    // (avoids noisy 401 console errors for signed-out visitors)
    if (storedCurrentUser?.authSource === 'backend') {
      apiRequest('/auth/me')
        .then((res) => {
          const apiUser = res?.data?.user;
          if (!apiUser) return;
          const normalizedEmail = (apiUser.email || '').trim().toLowerCase();
          const storedCustom = loadJsonStorage('fyvora_custom_freelancers', []);
          const matchedFreelancer = Array.isArray(storedCustom)
            ? storedCustom.find((f) => f?.ownerEmail === normalizedEmail)
            : null;
          const hydrated =
            ['ambassador', 'co_developer', 'manager'].includes(apiUser.role)
              ? {
                  ...apiUser,
                  authSource: 'backend',
                }
              : {
                  ...apiUser,
                  authSource: 'backend',
                  ...(matchedFreelancer
                    ? { role: 'freelancer', freelancerProfile: matchedFreelancer }
                    : {}),
                };
          setCurrentUser(hydrated);
          saveJsonStorage('fyvora_current_user', hydrated);
        })
        .catch((err) => {
          if (err?.status === 401) {
            clearActiveUserSessionState();
          }
        });
    }

    if (initialEmail) {
      const cartsByUser = loadJsonStorage('fyvora_cart_by_user', {});
      const userCart = Array.isArray(cartsByUser?.[initialEmail])
        ? cartsByUser[initialEmail]
        : [];
      const uniqueCart = [];
      const seenIds = new Set();
      userCart.forEach((item) => {
        if (item && item.id && !seenIds.has(item.id)) {
          seenIds.add(item.id);
          uniqueCart.push({ ...item, qty: 1 });
        }
      });
      setCart(uniqueCart);
    } else {
      setCart([]);
    }
    setCartHydrated(true);

    const storedPurchases = loadJsonStorage('fyvora_purchased_products', {});
    if (
      storedPurchases &&
      typeof storedPurchases === 'object' &&
      !Array.isArray(storedPurchases)
    ) {
      setPurchasedByUser(storedPurchases);
    }

    // Remove legacy dummy cached freelancers so only real DB records are shown
    try {
      window.localStorage.removeItem('fyvora_custom_freelancers');
    } catch {
      // Ignore storage errors
    }

    // Load live store catalog from PostgreSQL
    refreshStoreProducts();

    // Load first batch (10) of live verified database freelancers
    setFreelancersLoading(true);
    apiRequest('/freelancers?limit=10&offset=0', { skipAuthRefresh: true })
      .then((res) => {
        const dbList = Array.isArray(res?.data?.freelancers)
          ? res.data.freelancers
          : [];
        setFreelancers(dbList);
        if (res?.data?.counts && typeof res.data.counts === 'object') {
          setFreelancerCategoryCounts(res.data.counts);
        }
        const pag = res?.data?.pagination;
        setFreelancersTotal(Number(pag?.total ?? dbList.length));
        setFreelancersHasMore(Boolean(pag?.hasMore));
      })
      .catch(() => {
        setFreelancers([]);
        setFreelancersTotal(0);
        setFreelancersHasMore(false);
      })
      .finally(() => {
        setFreelancersLoading(false);
      });

    // Load live verified reviews & student feedback from PostgreSQL
    Promise.allSettled([
      apiRequest('/freelancers/reviews', { skipAuthRefresh: true }),
      apiRequest('/feedback', { skipAuthRefresh: true }),
    ]).then(([revResult, fbResult]) => {
      const freelancerReviews =
        revResult.status === 'fulfilled' &&
        Array.isArray(revResult.value?.data?.reviews)
          ? revResult.value.data.reviews
          : [];
      const studentFeedback =
        fbResult.status === 'fulfilled' &&
        Array.isArray(fbResult.value?.data?.feedback)
          ? fbResult.value.data.feedback
          : [];
      const combined = [...studentFeedback, ...freelancerReviews].sort((a, b) => {
        const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
      setReviews(combined);
    });

    // Clean up legacy local-only project requests so live PostgreSQL records are the single source of truth
    try {
      window.localStorage.removeItem('fyvora_freelancer_requests');
    } catch {
      // Ignore storage errors
    }

    const storedMyProjects = loadJsonStorage('fyvora_my_projects_by_user', {});
    if (
      storedMyProjects &&
      typeof storedMyProjects === 'object' &&
      !Array.isArray(storedMyProjects)
    ) {
      setMyProjectsByUser(storedMyProjects);
    }

    const exitTimer = setTimeout(() => setIsBootExiting(true), 850);
    const bootTimer = setTimeout(() => setIsBootLoading(false), 1150);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(bootTimer);
    };
  }, []);

  // Hydrate cart strictly from PostgreSQL for authenticated backend users
  useEffect(() => {
    if (!cartHydrated) return;
    if (!currentUser) {
      setCart([]);
      setWishlistedProducts({});
      setWishlistItems([]);
      return;
    }
    if (currentUser.authSource === 'backend') {
      let cancelled = false;
      apiRequest('/users/me/cart')
        .then((res) => {
          if (cancelled) return;
          const dbItems = Array.isArray(res?.data?.items) ? res.data.items : [];
          setCart(dbItems.map((item) => ({ ...item, qty: 1 })));
        })
        .catch(() => {
          if (!cancelled) setCart([]);
        });
      return () => {
        cancelled = true;
      };
    }
    const emailKey = (currentUser?.email || '').trim().toLowerCase();
    if (!emailKey) return undefined;
    const cartsByUser = loadJsonStorage('fyvora_cart_by_user', {});
    const userCart = Array.isArray(cartsByUser?.[emailKey])
      ? cartsByUser[emailKey]
      : [];
    const uniqueCart = [];
    const seenIds = new Set();
    userCart.forEach((item) => {
      if (item && item.id && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        uniqueCart.push({ ...item, qty: 1 });
      }
    });
    setCart(uniqueCart);
    return undefined;
  }, [currentUser?.id, currentUser?.email, currentUser?.authSource, cartHydrated]);

  // Hydrate persisted My Product library (claimed free items & verified purchases) strictly from PostgreSQL
  useEffect(() => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      setLibraryItems([]);
      return undefined;
    }
    let cancelled = false;
    apiRequest('/users/me/products')
      .then((res) => {
        if (cancelled) return;
        const dbItems = Array.isArray(res?.data?.items) ? res.data.items : [];
        setLibraryItems(dbItems);
      })
      .catch(() => {
        if (!cancelled) setLibraryItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentUser?.authSource]);

  // Hydrate persisted wishlist strictly from PostgreSQL for the authenticated user (never merge anonymous/other-user items)
  useEffect(() => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      if (!currentUser) {
        setWishlistedProducts({});
        setWishlistItems([]);
      }
      return;
    }
    let cancelled = false;
    apiRequest('/users/me/wishlist')
      .then((res) => {
        if (cancelled) return;
        const serverIds = Array.isArray(res?.data?.productIds)
          ? res.data.productIds
          : [];
        const serverItems = Array.isArray(res?.data?.items)
          ? res.data.items
          : [];
        const nextMap = {};
        serverIds.forEach((id) => {
          nextMap[id] = true;
        });
        setWishlistedProducts(nextMap);
        setWishlistItems(serverItems);
      })
      .catch(() => {
        if (!cancelled) {
          setWishlistedProducts({});
          setWishlistItems([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentUser?.authSource]);


  // Hydrate authenticated user's submitted freelancer ratings, product ratings & Fyvora feedback from PostgreSQL
  useEffect(() => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      setMyRatingsByProject({});
      setMyRatingsByFreelancer({});
      setMyProductRatings({});
      setMyFeedback(null);
      return;
    }
    let cancelled = false;
    apiRequest('/freelancers/ratings/mine')
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data?.ratings) ? res.data.ratings : [];
        const byProject = {};
        const byFreelancer = {};
        list.forEach((item) => {
          if (item?.projectRef) byProject[item.projectRef] = item;
          if (item?.freelancerId) byFreelancer[item.freelancerId] = item;
        });
        setMyRatingsByProject(byProject);
        setMyRatingsByFreelancer(byFreelancer);
      })
      .catch(() => {
        if (!cancelled) {
          setMyRatingsByProject({});
          setMyRatingsByFreelancer({});
        }
      });

    apiRequest('/feedback/mine')
      .then((res) => {
        if (cancelled) return;
        setMyFeedback(res?.data?.feedback || null);
      })
      .catch(() => {
        if (!cancelled) setMyFeedback(null);
      });

    apiRequest('/products/ratings/mine')
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data?.ratings) ? res.data.ratings : [];
        const map = {};
        list.forEach((item) => {
          if (item?.productId) map[item.productId] = item;
        });
        setMyProductRatings(map);
      })
      .catch(() => {
        if (!cancelled) setMyProductRatings({});
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentUser?.authSource]);


  const submitFreelancerRating = async ({ freelancerId, projectRef, rating, reviewText }) => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      showToast('Please log in first to rate a freelancer.');
      openLoginPage('login');
      return { ok: false };
    }
    if (myRatingsByFreelancer?.[freelancerId]) {
      showToast('You have already rated.');
      return { ok: false };
    }
    try {
      const res = await apiRequest(`/freelancers/${encodeURIComponent(freelancerId)}/ratings`, {
        method: 'POST',
        body: {
          projectRef,
          projectCompleted: true,
          rating: Number(rating),
          reviewText: String(reviewText || '').trim(),
        },
      });
      const stats = res?.data?.stats;
      if (stats) {
        setFreelancers((prev) =>
          prev.map((f) =>
            f.id === freelancerId
              ? {
                  ...f,
                  rating: stats.rating,
                  ratingCount: stats.ratingCount,
                  projects: stats.projectsCount,
                }
              : f
          )
        );
      }
      const savedEntry = {
        freelancerId,
        projectRef,
        rating: Number(rating),
        reviewText: String(reviewText || '').trim(),
      };
      setMyRatingsByProject((prev) => ({
        ...prev,
        [projectRef]: savedEntry,
      }));
      setMyRatingsByFreelancer((prev) => ({
        ...prev,
        [freelancerId]: savedEntry,
      }));
      updateRequestsList((prev) =>
        prev.map((req) =>
          req.id === projectRef ? { ...req, ratedByStudent: Number(rating) } : req
        )
      );
      const emailKey = (currentUser?.email || '').trim().toLowerCase();
      if (emailKey) {
        setMyProjectsByUser((prev) => {
          const existing = Array.isArray(prev[emailKey]) ? prev[emailKey] : [];
          if (!existing.some((item) => item.id === projectRef)) return prev;
          const nextList = existing.map((item) =>
            item.id === projectRef
              ? { ...item, ratingGiven: Number(rating) }
              : item
          );
          const nextMap = { ...prev, [emailKey]: nextList };
          saveJsonStorage('fyvora_my_projects_by_user', nextMap);
          return nextMap;
        });
      }
      if (String(reviewText || '').trim()) {
        Promise.allSettled([
          apiRequest('/freelancers/reviews', { skipAuthRefresh: true }),
          apiRequest('/feedback', { skipAuthRefresh: true }),
        ]).then(([revResult, fbResult]) => {
          const freelancerReviews =
            revResult.status === 'fulfilled' &&
            Array.isArray(revResult.value?.data?.reviews)
              ? revResult.value.data.reviews
              : [];
          const studentFeedback =
            fbResult.status === 'fulfilled' &&
            Array.isArray(fbResult.value?.data?.feedback)
              ? fbResult.value.data.feedback
              : [];
          const combined = [...studentFeedback, ...freelancerReviews].sort((a, b) => {
            const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
            return tb - ta;
          });
          setReviews(combined);
        });
      }
      showToast(res?.message || 'Thank you! Your rating has been saved.');
      return { ok: true };
    } catch (err) {
      showToast(err?.message || 'Could not submit rating right now.');
      return { ok: false };
    }
  };

  const submitProductRating = async ({ productId, rating, reviewText = '' }) => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      showToast('Please log in first to rate this product.');
      openLoginPage('login');
      return { ok: false };
    }
    if (myProductRatings?.[productId]) {
      showToast('You have already rated.');
      return { ok: false };
    }
    try {
      const res = await apiRequest(
        `/products/${encodeURIComponent(productId)}/ratings`,
        {
          method: 'POST',
          body: {
            rating: Number(rating),
            reviewText: String(reviewText || '').trim(),
          },
        }
      );
      setMyProductRatings((prev) => ({
        ...prev,
        [productId]: {
          productId,
          rating: Number(rating),
          reviewText: String(reviewText || '').trim(),
        },
      }));
      showToast(res?.message || 'Thank you! Your product rating has been saved.');
      return { ok: true, data: res?.data };
    } catch (err) {
      showToast(err?.message || 'Could not submit product rating right now.');
      return { ok: false };
    }
  };

  const submitStudentFeedback = async ({ rating, message }) => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      showToast('Please log in first to rate or share feedback');
      openLoginPage('login');
      return false;
    }
    const cleanMsg = String(message || '').trim();
    if (myFeedback && (!cleanMsg || myFeedback.quote)) {
      showToast('You have already rated.');
      return false;
    }
    try {
      const res = await apiRequest('/feedback', {
        method: 'POST',
        body: {
          rating: Number(myFeedback ? myFeedback.rating : rating),
          message: cleanMsg,
        },
      });
      const entry = res?.data?.feedback;
      if (entry) {
        setMyFeedback(entry);
        if (entry.quote && String(entry.quote).trim()) {
          setReviews((prev) => [
            entry,
            ...prev.filter((item) => item?.id !== entry.id),
          ]);
        }
      }
      showToast(
        res?.message ||
          (cleanMsg
            ? 'Thank you for sharing your feedback!'
            : 'Thank you for rating Fyvora!')
      );
      return true;
    } catch (err) {
      if (err?.status === 409) {
        showToast('You have already rated.');
        apiRequest('/feedback/mine')
          .then((mineRes) => {
            if (mineRes?.data?.feedback) setMyFeedback(mineRes.data.feedback);
          })
          .catch(() => {});
        return false;
      }
      showToast(err?.message || 'Could not submit feedback right now. Please try again.');
      return false;
    }
  };

  // Hydrate authenticated user's live freelancer profile & private Student ID status from PostgreSQL
  useEffect(() => {
    if (
      !currentUser ||
      currentUser.authSource !== 'backend' ||
      ['ambassador', 'co_developer', 'manager'].includes(currentUser.role)
    ) return;
    let cancelled = false;
    apiRequest('/freelancers/me')
      .then((res) => {
        if (cancelled) return;
        const profile = res?.data?.profile;
        const studentIdInfo = res?.data?.studentId || {};
        const hasStudentId = Boolean(studentIdInfo.hasStudentId);
        const studentIdPreviewUrl = studentIdInfo.previewUrl || '';
        const govtIdType = studentIdInfo.govtIdType || 'Aadhaar';
        const hydratedIsStudent =
          res?.data?.isStudent === true
            ? true
            : res?.data?.isStudent === false
              ? false
              : undefined;

        if (hydratedIsStudent !== undefined) {
          setStudentForm((prev) => ({
            ...prev,
            isStudent:
              prev.isStudent === null ? hydratedIsStudent : prev.isStudent,
          }));
        }

        if (!profile) {
          setFreelancerForm((prev) => ({
            ...prev,
            hasStudentId,
            studentIdPreviewUrl,
            govtIdType,
          }));
          return;
        }
        const pad5 = (arr = []) => [
          arr[0] || '',
          arr[1] || '',
          arr[2] || '',
          arr[3] || '',
          arr[4] || '',
        ];
        const matchedDomainOpt = getFreelancerDomainOption(profile.domain);
        const core = Array.isArray(profile.customCoreSkills)
          ? profile.customCoreSkills
          : [];
        const rawEntries =
          Array.isArray(profile.roleEntries) && profile.roleEntries.length > 0
            ? profile.roleEntries.map((entry, idx) => ({
                domain: entry.domain || '',
                role: entry.role || '',
                bio: entry.bio || '',
                thumbnailUrl:
                  entry.thumbnailUrl ||
                  (idx === 0 ? profile.thumbnailUrl || profile.thumbnail || '' : ''),
                services: Array.isArray(entry.services)
                  ? entry.services.map((s) => ({
                      name: s.name,
                      price: String(s.price ?? 99),
                    }))
                  : [],
              }))
            : [
                {
                  domain: matchedDomainOpt ? matchedDomainOpt.domain : profile.domain || '',
                  role: profile.role || '',
                  bio: '',
                  thumbnailUrl: profile.thumbnailUrl || profile.thumbnail || '',
                  services: core.map((name) => ({
                    name,
                    price: String(profile.servicePrices?.[name] ?? profile.lowestProjectCost ?? 99),
                  })),
                },
              ];
        setFreelancerForm({
          hasStudentId,
          studentIdPreviewUrl,
          govtIdType,
          roleCount: Math.min(5, Math.max(1, rawEntries.length)),
          roleEntries: rawEntries,
          role: profile.role || '',
          domain: matchedDomainOpt ? matchedDomainOpt.domain : profile.domain || '',
          specialistIn: profile.specialistIn || core.join(', '),
          customCoreSkills: core,
          portfolioUrl: profile.portfolioUrl || '',
          telegramUrl: profile.telegramUrl || '',
          linkedinUrl: profile.linkedinUrl || '',
          avatar: profile.avatarUrl || profile.avatar || '',
          thumbnail: profile.thumbnailUrl || profile.thumbnail || '',
          status: 'On Campus',
          responseTime: (profile.responseTime || '~15m').replace(/\s*mins$/i, 'm'),
          startingPrice: String(profile.lowestProjectCost || 99),
          bio: profile.bio || '',
          skills: pad5(profile.skills),
          workExperiences: Array.isArray(profile.workExperiences)
            ? profile.workExperiences.map((w) => ({
                positionType: w.positionType === 'Job' ? 'Job' : 'Internship',
                role: w.role || '',
                company: w.company || '',
                startDate: w.startDate || '',
                isCurrent: Boolean(w.isCurrent),
                endDate: w.isCurrent ? '' : w.endDate || '',
              }))
            : [],
        });
        setCurrentUser((prev) => {
          if (!prev) return prev;
          const next = {
            ...prev,
            isStudent:
              hydratedIsStudent !== undefined ? hydratedIsStudent : prev.isStudent,
            hasStudentId,
            role: prev.role === 'admin' ? 'admin' : 'freelancer',
            freelancerProfile: { ...profile, ownerEmail: (prev.email || '').toLowerCase() },
          };
          saveJsonStorage('fyvora_current_user', next);
          return next;
        });
      })
      .catch(() => {
        // Ignore silently
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentUser?.authSource]);

  const upsertProjectState = useCallback((project) => {
    if (!project?.id) return;
    setFreelancerRequests((prev) => {
      const idx = prev.findIndex((item) => item.id === project.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...prev[idx],
          ...project,
          unreadCount:
            project.unreadCount !== undefined
              ? project.unreadCount
              : prev[idx].unreadCount || 0,
        };
        return next;
      }
      return [project, ...prev];
    });
  }, []);

  const markProjectThreadRead = useCallback((projectId) => {
    if (!projectId) return;
    setFreelancerRequests((prev) =>
      prev.map((item) =>
        item.id === projectId ? { ...item, unreadCount: 0 } : item
      )
    );
  }, []);

  // Hydrate project requests, delivered/received projects & connect Socket.io for live updates and presence
  useEffect(() => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      disconnectSocket();
      if (!currentUser) {
        setFreelancerRequests([]);
      }
      return undefined;
    }

    let cancelled = false;
    apiRequest('/projects')
      .then((res) => {
        if (cancelled) return;
        const rows = Array.isArray(res?.data?.requests)
          ? res.data.requests
          : [];
        setFreelancerRequests(rows);
      })
      .catch(() => {
        if (!cancelled) setFreelancerRequests([]);
      });

    const sock = connectSocket();
    if (!sock) {
      return () => {
        cancelled = true;
      };
    }

    const onProjectUpdated = (payload) => {
      const updated = payload?.project;
      if (!updated?.id) return;
      upsertProjectState(updated);
    };

    const onPresenceUpdate = (payload) => {
      if (!payload?.userId) return;
      const { userId, isOnline, lastSeenAt } = payload;
      setFreelancerRequests((prev) =>
        prev.map((item) => {
          let changed = false;
          let next = item;
          if (item.studentId === userId) {
            next = {
              ...next,
              studentOnline: Boolean(isOnline),
              studentLastSeen: lastSeenAt || next.studentLastSeen || '',
            };
            changed = true;
          }
          if (item.freelancerUserId === userId) {
            next = {
              ...next,
              freelancerOnline: Boolean(isOnline),
              freelancerLastSeen: lastSeenAt || next.freelancerLastSeen || '',
            };
            changed = true;
          }
          return changed ? next : item;
        })
      );
    };

    const onThreadNotify = (payload) => {
      if (!payload?.projectId) return;
      const isFromSelf = payload.senderId && payload.senderId === currentUser.id;
      setFreelancerRequests((prev) =>
        prev.map((item) => {
          if (item.id !== payload.projectId) return item;
          return {
            ...item,
            lastMessage: payload.lastMessage || item.lastMessage || null,
            unreadCount: isFromSelf
              ? item.unreadCount || 0
              : Number(item.unreadCount || 0) + 1,
          };
        })
      );
    };

    const onChatTerminated = (payload) => {
      if (!payload?.projectId) return;
      setFreelancerRequests((prev) =>
        prev.map((item) =>
          item.id === payload.projectId
            ? {
                ...item,
                chatTerminated: true,
                chatTerminatedAt: payload.chatTerminatedAt || new Date().toISOString(),
                chatTerminatedByRole: payload.chatTerminatedByRole || null,
              }
            : item
        )
      );
    };

    sock.on('project:updated', onProjectUpdated);
    sock.on('presence:update', onPresenceUpdate);
    sock.on('thread:notify', onThreadNotify);
    sock.on('chat:terminated', onChatTerminated);

    return () => {
      cancelled = true;
      sock.off('project:updated', onProjectUpdated);
      sock.off('presence:update', onPresenceUpdate);
      sock.off('thread:notify', onThreadNotify);
      sock.off('chat:terminated', onChatTerminated);
    };
  }, [
    currentUser?.id,
    currentUser?.authSource,
    currentUser?.role,
    upsertProjectState,
  ]);

  // Persist cart locally only for non-backend sessions (backend users sync directly with PostgreSQL)
  useEffect(() => {
    if (!cartHydrated || currentUser?.authSource === 'backend') return;
    const emailKey = (currentUser?.email || '').trim().toLowerCase();
    if (!emailKey) return;
    const existingMap = loadJsonStorage('fyvora_cart_by_user', {});
    const nextMap =
      existingMap && typeof existingMap === 'object' && !Array.isArray(existingMap)
        ? { ...existingMap }
        : {};
    if (cart.length === 0) {
      delete nextMap[emailKey];
    } else {
      nextMap[emailKey] = cart;
    }
    saveJsonStorage('fyvora_cart_by_user', nextMap);
  }, [cart, cartHydrated, currentUser?.email, currentUser?.authSource]);

  // Sync account form defaults whenever currentUser loads/changes
  useEffect(() => {
    if (!currentUser) return;
    const rawStream = String(currentUser.stream || '').trim();
    const matchedStream =
      !rawStream
        ? 'B.Tech'
        : STREAM_OPTIONS.includes(rawStream) && rawStream !== 'Other'
          ? rawStream
          : 'Other';
    const customStream = matchedStream === 'Other' ? rawStream : '';

    const branchOptions = getBranchOptionsForStream(matchedStream);
    const legacyBranchMap = {
      CSE: 'Computer Science and Engineering (CSE)',
      IT: 'Information Technology (IT)',
      ECE: 'Electronics and Communication Engineering (ECE)',
      ETC: 'Electronics and Communication Engineering (ECE)',
      EEE: 'Electrical and Electronics Engineering (EEE)',
      Electrical: 'Electrical Engineering (EE)',
      Mechanical: 'Mechanical Engineering',
      Civil: 'Civil Engineering',
      Production: 'Production Engineering',
    };
    const rawBranch = String(currentUser.branch || '').trim();
    const normalizedBranch =
      matchedStream === 'B.Tech' && legacyBranchMap[rawBranch]
        ? legacyBranchMap[rawBranch]
        : rawBranch;
    const isPresetBranch =
      normalizedBranch &&
      branchOptions.includes(normalizedBranch) &&
      normalizedBranch !== 'Other';
    const branch = !normalizedBranch
      ? branchOptions[0]
      : isPresetBranch
        ? normalizedBranch
        : 'Other';
    const customBranch = branch === 'Other' ? normalizedBranch : '';

    const yearOptions = getYearOptionsForStream(matchedStream);
    const rawYear = String(currentUser.year || '').trim();
    const isPresetYear =
      rawYear && yearOptions.includes(rawYear) && rawYear !== 'Other';
    const year = !rawYear ? yearOptions[0] : isPresetYear ? rawYear : 'Other';
    const customYear = year === 'Other' ? rawYear : '';

    setStudentForm({
      isStudent:
        currentUser.isStudent === true
          ? true
          : currentUser.isStudent === false
            ? false
            : currentUser.studentCompleted &&
                currentUser.college &&
                currentUser.college !== 'University Campus'
              ? true
              : null,
      name: currentUser.name || '',
      stream: matchedStream,
      customStream,
      college:
        currentUser.college && currentUser.college !== 'University Campus'
          ? currentUser.college
          : '',
      branch,
      customBranch,
      year,
      customYear,
      admissionYear:
        currentUser.admissionYear !== null && currentUser.admissionYear !== undefined
          ? String(currentUser.admissionYear)
          : '',
      passoutYear:
        currentUser.passoutYear !== null && currentUser.passoutYear !== undefined
          ? String(currentUser.passoutYear)
          : '',
      organizationName: currentUser.organizationName || '',
      yearsOfExperience:
        currentUser.yearsOfExperience !== null &&
        currentUser.yearsOfExperience !== undefined
          ? String(currentUser.yearsOfExperience)
          : '',
    });

    const existingFreelancer =
      freelancers.find(
        (f) =>
          f.isMine ||
          (currentUser.freelancerProfile?.id &&
            f.id === currentUser.freelancerProfile.id) ||
          (f.ownerEmail &&
            currentUser.email &&
            f.ownerEmail === currentUser.email.toLowerCase())
      ) || currentUser.freelancerProfile;

    if (existingFreelancer) {
      const parsed = parseHostelInfo(existingFreelancer.hostel);
      const rawPrice = String(existingFreelancer.price || '99').replace(/\D/g, '');
      const pad5 = (arr = []) => [
        arr[0] || '',
        arr[1] || '',
        arr[2] || '',
        arr[3] || '',
        arr[4] || '',
      ];
      const matchedDomainOpt = getFreelancerDomainOption(
        existingFreelancer.domain
      );
      const existingSpecialists = matchedDomainOpt
        ? getFreelancerCustomMeta(existingFreelancer).coreSkills.filter((s) =>
            matchedDomainOpt.specialists.includes(s)
          )
        : [];
      const hydratedEntries =
        Array.isArray(existingFreelancer.roleEntries) &&
        existingFreelancer.roleEntries.length > 0
          ? existingFreelancer.roleEntries.map((entry, idx) => ({
              domain: entry.domain || '',
              role: entry.role || '',
              bio: entry.bio || '',
              thumbnailUrl:
                entry.thumbnailUrl ||
                (idx === 0
                  ? existingFreelancer.thumbnailUrl || existingFreelancer.thumbnail || ''
                  : ''),
              services: Array.isArray(entry.services)
                ? entry.services.map((s) => ({
                    name: s.name,
                    price: String(s.price ?? 99),
                  }))
                : [],
            }))
          : [
              {
                domain: matchedDomainOpt ? matchedDomainOpt.domain : '',
                role: existingFreelancer.role || '',
                bio: '',
                thumbnailUrl:
                  existingFreelancer.thumbnailUrl || existingFreelancer.thumbnail || '',
                services: existingSpecialists.map((name) => ({
                  name,
                  price: String(
                    existingFreelancer.servicePrices?.[name] ?? (rawPrice || 99)
                  ),
                })),
              },
            ];
      setFreelancerForm((prev) => ({
        hasStudentId: Boolean(currentUser.hasStudentId || prev.hasStudentId),
        studentIdPreviewUrl: prev.studentIdPreviewUrl || '',
        govtIdType: currentUser.govtIdType || prev.govtIdType || 'Aadhaar',
        roleCount: Math.min(5, Math.max(1, hydratedEntries.length)),
        roleEntries: hydratedEntries,
        role: existingFreelancer.role || prev.role || '',
        domain: matchedDomainOpt ? matchedDomainOpt.domain : prev.domain || '',
        specialistIn:
          existingSpecialists.length > 0
            ? existingSpecialists.join(', ')
            : existingFreelancer.specialistIn || prev.specialistIn || '',
        customCoreSkills:
          existingSpecialists.length > 0
            ? existingSpecialists
            : getFreelancerCustomMeta(existingFreelancer).coreSkills,
        portfolioUrl: existingFreelancer.portfolioUrl || '',
        telegramUrl: existingFreelancer.telegramUrl || '',
        linkedinUrl: existingFreelancer.linkedinUrl || '',
        avatar: existingFreelancer.avatar || prev.avatar || '',
        thumbnail:
          existingFreelancer.thumbnailUrl ||
          existingFreelancer.thumbnail ||
          prev.thumbnail ||
          '',
        status: 'On Campus',
        responseTime: (parsed.responseTime || '~15m').replace(/\s*mins$/i, 'm'),
        startingPrice: rawPrice || '99',
        bio: existingFreelancer.bio || '',
        skills: pad5(existingFreelancer.skills),
        workExperiences: Array.isArray(existingFreelancer.workExperiences)
          ? existingFreelancer.workExperiences.map((w) => ({
              positionType: w.positionType === 'Job' ? 'Job' : 'Internship',
              role: w.role || '',
              company: w.company || '',
              startDate: w.startDate || '',
              isCurrent: Boolean(w.isCurrent),
              endDate: w.isCurrent ? '' : w.endDate || '',
            }))
          : [],
      }));
    }
    // Only re-seed form state when switching accounts (never wipe unsaved edits/uploads on freelancers or avatar updates)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, currentUser?.email]);

  // In-app Navigation History Stack (so Back always returns strictly to the previous page)
  const historyStackRef = useRef([]);
  const navigatingBackRef = useRef(false);
  const [previousPath, setPreviousPath] = useState(null);

  // Clean up open menus & record visited route on route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    setDomainSelectOpen(false);
    setSpecialistSelectOpen(false);

    const search = typeof window !== 'undefined' ? window.location.search : '';
    const fullPath = `${pathname}${search}`;
    const stack = historyStackRef.current;

    if (navigatingBackRef.current) {
      navigatingBackRef.current = false;
      if (stack.length >= 2 && stack[stack.length - 2] === fullPath) {
        stack.pop();
      } else if (stack[stack.length - 1] !== fullPath) {
        stack.push(fullPath);
      }
    } else if (stack.length >= 2 && stack[stack.length - 2] === fullPath) {
      stack.pop();
    } else if (stack[stack.length - 1] !== fullPath) {
      stack.push(fullPath);
    }

    setPreviousPath(stack.length >= 2 ? stack[stack.length - 2] : null);

    if (routeSafetyTimerRef.current) {
      clearTimeout(routeSafetyTimerRef.current);
      routeSafetyTimerRef.current = null;
    }
    if (routeHideTimerRef.current) clearTimeout(routeHideTimerRef.current);
    routeHideTimerRef.current = setTimeout(() => {
      setIsRouteLoading(false);
    }, 260);
    return () => {
      if (routeHideTimerRef.current) clearTimeout(routeHideTimerRef.current);
    };
  }, [pathname]);

  useEscapeKey(() => {
    if (authModalOpen) {
      setAuthModalOpen(false);
      setAuthModalRedirect(null);
      setAuthError('');
    }
    if (setPasswordModalOpen) {
      setSetPasswordModalOpen(false);
    }
    if (selectedFreelancer) setSelectedFreelancer(null);
    if (bagOpen) setBagOpen(false);
    if (mobileMenuOpen) setMobileMenuOpen(false);
    if (accountMenuOpen) setAccountMenuOpen(false);
    if (domainSelectOpen) setDomainSelectOpen(false);
    if (specialistSelectOpen) setSpecialistSelectOpen(false);
  });

  useOutsideDismiss(
    accountMenuOpen || domainSelectOpen || specialistSelectOpen,
    [
      {
        open: accountMenuOpen,
        ref: accountMenuRef,
        onClose: () => setAccountMenuOpen(false),
      },
      {
        open: domainSelectOpen,
        ref: domainSelectRef,
        onClose: () => setDomainSelectOpen(false),
      },
      {
        open: specialistSelectOpen,
        ref: specialistSelectRef,
        onClose: () => setSpecialistSelectOpen(false),
      },
    ]
  );

  // Route Navigation Helpers
  const pushRoute = (targetUrl) => {
    const nextPath = String(targetUrl || '/').split('#')[0].split('?')[0] || '/';
    if (nextPath !== pathname) {
      if (routeHideTimerRef.current) clearTimeout(routeHideTimerRef.current);
      if (routeSafetyTimerRef.current) clearTimeout(routeSafetyTimerRef.current);
      setIsRouteLoading(true);
      routeSafetyTimerRef.current = setTimeout(() => {
        setIsRouteLoading(false);
        routeSafetyTimerRef.current = null;
      }, 4000);
    }
    router.push(targetUrl);
  };

  const goHome = (scrollToId = null) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    if (pathname === '/') {
      if (scrollToId) {
        const target = document.getElementById(scrollToId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    pushRoute(scrollToId ? `/#${scrollToId}` : '/');
  };

  const openCategoryPage = (categoryId) => {
    const cat = findStoreCategory(categoryId);
    const slug = cat?.slug || categoryId;
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute(`/store/${slug}`);
  };

  const openCustomTemplatePage = (customCatId) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute(`/custom-template/${customCatId}`);
  };

  const openProductPage = (product) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute(getProductUrl(product, pathname));
  };

  const goBack = (fallbackUrl = '/') => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const currentFullPath = `${pathname}${search}`;
    const stack = historyStackRef.current;
    const prevTarget =
      stack.length >= 2 ? stack[stack.length - 2] : previousPath;
    if (prevTarget && prevTarget !== currentFullPath) {
      navigatingBackRef.current = true;
      pushRoute(prevTarget);
      return;
    }
    pushRoute(fallbackUrl || '/');
  };

  const resolvePostAuthDestination = () => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const redir =
      typeof window !== 'undefined'
        ? new URLSearchParams(search).get('redirect')
        : null;
    if (
      redir &&
      redir.startsWith('/') &&
      !redir.startsWith('//') &&
      !redir.startsWith('/login')
    ) {
      return redir;
    }
    if (
      previousPath &&
      previousPath.startsWith('/') &&
      !previousPath.startsWith('/login')
    ) {
      return previousPath;
    }
    return '/';
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
    setAuthModalRedirect(null);
    setAuthError('');
  };

  const openLoginPage = (mode = 'login', redirectTarget = null) => {
    setAuthError('');
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    setBagOpen(false);
    const cleanTarget =
      redirectTarget &&
      typeof redirectTarget === 'string' &&
      redirectTarget.startsWith('/') &&
      !redirectTarget.startsWith('//') &&
      !redirectTarget.startsWith('/login')
        ? redirectTarget
        : null;
    setAuthModalMode('login');
    setAuthModalRedirect(
      cleanTarget && cleanTarget !== pathname ? cleanTarget : null
    );
    setAuthModalOpen(true);
  };

  const openManageAccountPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/account');
      return;
    }
    setDomainSelectOpen(false);
    setSpecialistSelectOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/account');
  };

  const openFreelancersChatPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/freelancers-chat');
      return;
    }
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/freelancers-chat');
  };

  const openWishlistPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/wishlist');
      return;
    }
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/wishlist');
  };

  const openMyProductPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/my-product');
      return;
    }
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/my-product');
  };

  const openMyProjectsPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/my-projects');
      return;
    }
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/my-projects');
  };

  const openFreelancerDetailsPage = (freelancer) => {
    if (!freelancer?.id) return;
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute(`/freelancers/${encodeURIComponent(freelancer.id)}`);
  };

  const openAboutPage = () => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/about');
  };

  const openDevPortalPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/dev-portal');
      return;
    }
    if (!currentUser.isDeveloper) {
      showToast('Developer access required.');
      return;
    }
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/dev-portal');
  };

  const openAmbassadorPortalPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/ambassador');
      return;
    }
    if (currentUser.role !== 'ambassador') {
      showToast('Student Ambassador access required.');
      return;
    }
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/ambassador');
  };

  const openCoDeveloperPortalPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/co-developer');
      return;
    }
    if (currentUser.role !== 'co_developer') {
      showToast('Co-Developer access required.');
      return;
    }
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/co-developer');
  };

  const openManagerPortalPage = () => {
    if (!currentUser) {
      openLoginPage('login', '/manager');
      return;
    }
    if (currentUser.role !== 'manager') {
      showToast('Store Manager access required.');
      return;
    }
    setBagOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    pushRoute('/manager');
  };

  // Direct Real ZIP Download for Free items (via /products/:id/download) & Paid Library Items (via /users/me/products/:id/download)
  const triggerDirectZipUrlDownload = (downloadUrl, fileName) => {
    if (typeof window === 'undefined' || !downloadUrl) return;
    const a = document.createElement('a');
    a.href = downloadUrl;
    if (fileName) a.download = fileName;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const downloadFreeProduct = async (product) => {
    if (!product?.id) return;
    if (!currentUser) {
      showToast('Please log in first to download files from Fyvora');
      openLoginPage('login');
      return;
    }

    if (currentUser.authSource === 'backend') {
      const isFree = Number(product.price) === 0;
      const endpoint = isFree
        ? `/products/${encodeURIComponent(product.id)}/download`
        : `/users/me/products/${encodeURIComponent(product.id)}/download`;
      if (!isFree && !libraryItems.some((item) => item.id === product.id)) {
        showToast('Complete payment to unlock this ZIP file.');
        return;
      }

      try {
        const res = await apiRequest(endpoint);
        const downloadUrl = res?.data?.downloadUrl;
        const fileName =
          res?.data?.fileName || product.zipFileName || 'resource.zip';
        if (Array.isArray(res?.data?.libraryItems)) {
          setLibraryItems(res.data.libraryItems);
        }
        if (!downloadUrl) {
          showToast('Download link is unavailable right now.');
          return;
        }
        triggerDirectZipUrlDownload(downloadUrl, fileName);
        showToast(
          isFree
            ? `Downloading "${fileName}" — saved to My Product`
            : `Downloading "${fileName}"`
        );
        return;
      } catch (err) {
        showToast(
          err?.message || 'The ZIP file for this resource is not available yet.'
        );
        return;
      }
    }

    triggerProductZipDownload(product);
    showToast(`Downloading "${product.title}" ZIP`);
  };

  const normalizedPurchaseEmail = (currentUser?.email || '')
    .trim()
    .toLowerCase();
  const purchasedProducts = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.authSource === 'backend') {
      return libraryItems;
    }
    if (!normalizedPurchaseEmail) return [];
    const list = purchasedByUser[normalizedPurchaseEmail];
    if (!Array.isArray(list)) return [];
    const resolved = [];
    const seen = new Set();
    list.forEach((entry) => {
      const id = typeof entry === 'string' ? entry : entry?.id;
      if (!id || seen.has(id)) return;
      seen.add(id);
      const base = products.find((p) => p.id === id);
      if (typeof entry === 'string') {
        if (base) resolved.push(base);
      } else {
        resolved.push(base ? { ...base, ...entry } : entry);
      }
    });
    return resolved;
  }, [currentUser, libraryItems, normalizedPurchaseEmail, purchasedByUser, products]);

  const purchasedProductIds = useMemo(
    () => purchasedProducts.map((p) => p.id),
    [purchasedProducts]
  );

  const addToCart = async (product) => {
    if (!product?.id) return;
    if (Number(product?.price) === 0) {
      showToast('Free items do not need Add to Cart — download directly.');
      openProductPage(product);
      return;
    }
    if (purchasedProductIds.includes(product?.id)) {
      await downloadFreeProduct(product);
      return;
    }
    if (!currentUser) {
      showToast('Please log in first to buy from Fyvora Store');
      openLoginPage('login');
      return;
    }
    if (!currentUser.studentCompleted) {
      showToast('Complete your basic Student details in Manage Your Account first');
      openManageAccountPage();
      return;
    }

    if (cart.some((item) => item.id === product.id)) {
      showToast(`"${product.title}" is already in your bag`);
      return;
    }

    const prevCart = cart;
    setCart((prev) => {
      if (prev.some((item) => item.id === product.id)) {
        return prev;
      }
      return [...prev, { ...product, qty: 1 }];
    });
    setCheckoutOrder(null);
    showToast(`Added "${product.title}" to your bag`);

    if (currentUser.authSource === 'backend') {
      apiRequest(`/users/me/cart/${encodeURIComponent(product.id)}`, {
        method: 'PUT',
        body: {
          title: product.title || 'Digital Resource',
          categoryId: product.categoryId || '',
          format: product.format || 'Digital File',
          price: Number(product.price ?? 0),
          originalPrice:
            product.originalPrice !== undefined && product.originalPrice !== null
              ? Number(product.originalPrice)
              : undefined,
          image: product.image || '',
          demoUrl: product.demoUrl || '',
        },
      })
        .then((res) => {
          if (Array.isArray(res?.data?.items)) {
            setCart(res.data.items.map((item) => ({ ...item, qty: 1 })));
          }
        })
        .catch((err) => {
          setCart(prevCart);
          showToast(err?.message || 'Could not update your cart right now.');
        });
    }
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, qty: Math.min(1, item.qty + delta) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (id) => {
    const prevCart = cart;
    setCart((prev) => prev.filter((item) => item.id !== id));

    if (currentUser?.authSource === 'backend') {
      apiRequest(`/users/me/cart/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
        .then((res) => {
          if (Array.isArray(res?.data?.items)) {
            setCart(res.data.items.map((item) => ({ ...item, qty: 1 })));
          }
        })
        .catch((err) => {
          setCart(prevCart);
          showToast(err?.message || 'Could not remove item from cart right now.');
        });
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const grandTotal = Math.max(0, subtotal - discount);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    if (promoInput.trim().toUpperCase() === 'FYVORA10') {
      setPromoApplied(true);
      showToast('Promo code applied — 10% discount unlocked');
    } else {
      showToast('Invalid promo code');
    }
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (!currentUser) {
      setBagOpen(false);
      showToast('Please log in first to complete checkout');
      openLoginPage('login');
      return;
    }
    if (!currentUser.studentCompleted) {
      setBagOpen(false);
      showToast('Complete basic Student details in Manage Your Account before buying');
      openManageAccountPage();
      return;
    }
    const paidItems = [...cart];
    const orderId = `FV-${Math.floor(100000 + Math.random() * 900000)}`;
    const purchasedAt = new Date().toISOString();
    const emailKey = (currentUser.email || '').trim().toLowerCase();
    if (emailKey) {
      setPurchasedByUser((prev) => {
        const existing = Array.isArray(prev[emailKey]) ? prev[emailKey] : [];
        const newRecords = paidItems.map((item) => ({
          ...item,
          orderId,
          purchasedAt,
        }));
        const newIdSet = new Set(newRecords.map((r) => r.id));
        const dedupedOld = existing.filter((oldItem) => {
          const oldId = typeof oldItem === 'string' ? oldItem : oldItem?.id;
          return oldId && !newIdSet.has(oldId);
        });
        const nextMap = { ...prev, [emailKey]: [...newRecords, ...dedupedOld] };
        saveJsonStorage('fyvora_purchased_products', nextMap);
        return nextMap;
      });
    }
    // Backend Razorpay verification hook: once POST /api/store-orders/verify succeeds, return unlocked items + orderId
    setCheckoutOrder({
      id: orderId,
      total: grandTotal,
      count: totalItems,
      items: paidItems,
      paymentVerified: true,
    });
    setCart([]);
    setPromoApplied(false);
    setPromoInput('');
    showToast(`Order ${orderId} confirmed — Check My Product to download`);
  };

  // Counts (prefer exact server-side totals so Homepage cards stay accurate across batches)
  const categoryCounts = useMemo(() => {
    const map = {};
    CATEGORIES.forEach((c) => {
      map[c.id] =
        productCategoryCounts && typeof productCategoryCounts[c.id] === 'number'
          ? productCategoryCounts[c.id]
          : products.filter((p) => p.categoryId === c.id).length;
    });
    return map;
  }, [products, productCategoryCounts]);

  const customCategoryCounts = useMemo(() => {
    const map = {};
    CUSTOM_TEMPLATE_CATEGORIES.forEach((cat) => {
      map[cat.id] =
        freelancerCategoryCounts &&
        typeof freelancerCategoryCounts[cat.id] === 'number'
          ? freelancerCategoryCounts[cat.id]
          : freelancers.filter((f) =>
              getFreelancerCustomMeta(f).categories.includes(cat.id)
            ).length;
    });
    return map;
  }, [freelancers, freelancerCategoryCounts]);

  const wishlistProducts = useMemo(() => {
    const resolved = [];
    const seen = new Set();

    wishlistItems.forEach((entry) => {
      if (!entry?.id || !wishlistedProducts[entry.id] || seen.has(entry.id)) {
        return;
      }
      seen.add(entry.id);
      const base = products.find((p) => p.id === entry.id);
      if (base) {
        resolved.push({ ...base, ...entry });
      } else if (entry.title) {
        resolved.push(entry);
      }
    });

    products.forEach((p) => {
      if (wishlistedProducts[p.id] && !seen.has(p.id)) {
        seen.add(p.id);
        resolved.push(p);
      }
    });

    return resolved;
  }, [products, wishlistItems, wishlistedProducts]);

  // Interactive Handlers
  const toggleWishlist = (product) => {
    if (!product?.id) return;
    if (!currentUser) {
      showToast('Please log in first to save items to your wishlist');
      openLoginPage('login');
      return;
    }
    const already = !!wishlistedProducts[product.id];
    const nextValue = !already;
    const prevSnapshot = { ...wishlistedProducts };
    const prevItems = wishlistItems;
    const nextMap = { ...wishlistedProducts };
    if (nextValue) {
      nextMap[product.id] = true;
    } else {
      delete nextMap[product.id];
    }

    setWishlistedProducts(nextMap);
    setWishlistItems((prev) => {
      if (!nextValue) return prev.filter((item) => item.id !== product.id);
      if (prev.some((item) => item.id === product.id)) return prev;
      return [{ ...product }, ...prev];
    });
    showToast(
      already
        ? `Removed "${product.title}" from wishlist`
        : `Saved "${product.title}" to wishlist`
    );

    if (currentUser.authSource === 'backend') {
      apiRequest(`/users/me/wishlist/${encodeURIComponent(product.id)}`, {
        method: nextValue ? 'PUT' : 'DELETE',
        ...(nextValue
          ? {
              body: {
                title: product.title || '',
                categoryId: product.categoryId || '',
                format: product.format || '',
                price: Number(product.price ?? 0),
                originalPrice:
                  product.originalPrice !== undefined &&
                  product.originalPrice !== null
                    ? Number(product.originalPrice)
                    : undefined,
                image: product.image || '',
                demoUrl: product.demoUrl || '',
              },
            }
          : {}),
      })
        .then((res) => {
          if (Array.isArray(res?.data?.items)) {
            setWishlistItems(res.data.items);
          }
        })
        .catch((err) => {
          setWishlistedProducts(prevSnapshot);
          setWishlistItems(prevItems);
          showToast(err?.message || 'Could not update wishlist right now.');
        });
    }
  };

  const upsertProjectForStudent = (req, ratingOverride = null) => {
    const studentKey = (req?.studentEmail || currentUser?.email || '')
      .trim()
      .toLowerCase();
    if (!studentKey || !req?.id) return;
    const savedRating =
      ratingOverride ??
      myRatingsByProject?.[req.id]?.rating ??
      req.ratedByStudent ??
      null;
    const nowIso = new Date().toISOString();
    const projectEntry = {
      id: req.id,
      projectTitle: req.projectTitle || 'Custom Project',
      requirement: req.requirement || '',
      freelancerId: req.freelancerId || '',
      freelancerName: req.freelancerName || 'Campus Freelancer',
      freelancerRole: req.freelancerRole || '',
      freelancerDomain: req.freelancerDomain || '',
      freelancerCollege: req.freelancerCollege || '',
      freelancerBranch: req.freelancerBranch || '',
      studentEmail: studentKey,
      studentName: req.studentName || currentUser?.name || 'Student',
      totalPrice: Number(req.totalPrice ?? req.startingPrice ?? 0),
      finalPaidTotal: Number(req.finalPaidTotal ?? req.totalPrice ?? 0),
      startingPrice: Number(req.startingPrice ?? 0),
      completedPhases: Number(req.completedPhases ?? req.totalPhases ?? 1),
      totalPhases: Number(req.totalPhases ?? 1),
      createdAt: req.createdAt || '',
      zipFileName: req.zipFileName || '',
      zipDataUrl: req.zipDataUrl || '',
      deliveredAt: req.deliveredAt || nowIso,
      downloadedAt: nowIso,
      ratingGiven: savedRating,
    };

    setMyProjectsByUser((prev) => {
      const existing = Array.isArray(prev[studentKey]) ? prev[studentKey] : [];
      const idx = existing.findIndex((p) => p.id === req.id);
      const nextList =
        idx >= 0
          ? existing.map((p, i) => (i === idx ? { ...p, ...projectEntry } : p))
          : [projectEntry, ...existing];
      const nextMap = { ...prev, [studentKey]: nextList };
      saveJsonStorage('fyvora_my_projects_by_user', nextMap);
      return nextMap;
    });
  };

  const recordProjectDownloaded = (req) => {
    const email = getActiveEmail();
    if (!req || !isOwnedByStudent(req, email)) return;
    const nowIso = new Date().toISOString();
    updateRequestsList((prev) =>
      prev.map((item) =>
        item.id === req.id
          ? {
              ...item,
              zipDownloaded: true,
              zipDownloadedAt: nowIso,
            }
          : item
      )
    );
    upsertProjectForStudent({ ...req, zipDownloaded: true, zipDownloadedAt: nowIso });
  };

  const deleteStudentChat = async (reqId) => {
    if (!currentUser || !reqId) return;
    if (currentUser.authSource === 'backend') {
      try {
        const res = await apiRequest(`/projects/${encodeURIComponent(reqId)}/chat`, {
          method: 'DELETE',
        });
        setFreelancerRequests((prev) =>
          prev.map((item) =>
            item.id === reqId ? { ...item, deletedByStudent: true } : item
          )
        );
        showToast(res?.message || 'Chat deleted — project saved in My Projects');
      } catch (err) {
        showToast(err?.message || 'Could not delete chat right now.');
      }
      return;
    }
    const email = getActiveEmail();
    if (!email) return;
    const target = freelancerRequests.find((r) => r.id === reqId);
    if (!target || !isOwnedByStudent(target, email)) return;
    if (!target.zipDownloaded) {
      showToast('Please download the project ZIP before deleting this chat.');
      return;
    }
    upsertProjectForStudent(target);
    updateRequestsList((prev) =>
      prev.map((item) =>
        item.id === reqId ? { ...item, deletedByStudent: true } : item
      )
    );
    showToast('Chat deleted — project saved in My Projects');
  };

  const terminateProjectChat = async (reqId) => {
    if (!currentUser || !reqId) return false;
    if (currentUser.authSource !== 'backend') {
      showToast('Please sign in to terminate this chat.');
      return false;
    }
    try {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(reqId)}/chat/terminate`,
        { method: 'POST' }
      );
      if (res?.data?.project) {
        upsertProjectState(res.data.project);
      } else {
        setFreelancerRequests((prev) =>
          prev.map((item) =>
            item.id === reqId
              ? { ...item, chatTerminated: true, chatTerminatedAt: new Date().toISOString() }
              : item
          )
        );
      }
      showToast(res?.message || 'Chat terminated and private chat files cleaned up.');
      return true;
    } catch (err) {
      showToast(err?.message || 'Could not terminate chat right now.');
      return false;
    }
  };

  const downloadProjectZip = async (project) => {
    if (!project?.id) return;
    if (currentUser?.authSource === 'backend') {
      if (!project.hasUploadedZip) {
        showToast('The freelancer has not uploaded the deliverable ZIP yet.');
        return;
      }
      try {
        const res = await apiRequest(
          `/projects/${encodeURIComponent(project.id)}/zip/download`
        );
        const downloadUrl = res?.data?.downloadUrl;
        const fileName = res?.data?.fileName || project.zipFileName || 'project.zip';
        if (downloadUrl) {
          triggerDirectZipUrlDownload(downloadUrl, fileName);
          showToast(`Downloading ${fileName}`);
          return;
        }
        showToast('Could not generate ZIP download link. Please try again.');
      } catch (err) {
        showToast(err?.message || 'Could not download project ZIP.');
      }
      return;
    }
    triggerProjectZipDownload(project);
    showToast('Downloading your project ZIP archive');
  };

  const updateRequestsList = (updater) => {
    setFreelancerRequests((prev) =>
      typeof updater === 'function' ? updater(prev) : updater
    );
  };

  const FREELANCER_CHAT_BLOCKED_MSG =
    "You are a freelancer, so you can't communicate with freelancers. Make a student account to chat.";

  const openMessageFreelancer = (freelancer) => {
    if (!freelancer) return;
    if (!currentUser) {
      showToast(`Please log in first to message ${freelancer.name}`);
      openLoginPage('login');
      return;
    }
    if (currentUser.role === 'freelancer') {
      showToast(FREELANCER_CHAT_BLOCKED_MSG);
      return;
    }
    setHireTitle('');
    setHireMessage('');
    setSelectedFreelancer(freelancer);
  };

  const handleSendHire = async (e) => {
    e.preventDefault();
    if (!selectedFreelancer) return;
    if (!currentUser) {
      const targetName = selectedFreelancer.name;
      setSelectedFreelancer(null);
      showToast(`Please log in first to send a request to ${targetName}`);
      openLoginPage('login');
      return;
    }
    if (currentUser.role === 'freelancer') {
      setSelectedFreelancer(null);
      showToast(FREELANCER_CHAT_BLOCKED_MSG);
      return;
    }

    const cleanedTitle =
      hireTitle.trim() ||
      `${selectedFreelancer.domain || selectedFreelancer.role} Project`;
    const cleanedRequirement = hireMessage.trim();

    if (currentUser.authSource === 'backend') {
      try {
        const res = await apiRequest('/projects', {
          method: 'POST',
          body: {
            freelancerId: selectedFreelancer.id,
            projectTitle: cleanedTitle,
            requirement: cleanedRequirement,
          },
        });
        const createdProject = res?.data?.project;
        if (createdProject) {
          upsertProjectState(createdProject);
        }
        showToast(
          res?.message ||
            `Request sent to ${selectedFreelancer.name}. Open Freelancers (Chat) in your account menu.`
        );
        setSelectedFreelancer(null);
        setHireTitle('');
        setHireMessage('');
      } catch (err) {
        showToast(
          err?.message || 'Could not send project request right now. Please try again.'
        );
      }
      return;
    }

    showToast('Please sign in with your Fyvora account to send a project request.');
    setSelectedFreelancer(null);
  };

  const getActiveEmail = () => (currentUser?.email || '').trim().toLowerCase();

  const isOwnedByFreelancer = (req, email) =>
    Boolean(
      (currentUser?.id && req?.freelancerUserId === currentUser.id) ||
        (email && req?.freelancerOwnerEmail && req.freelancerOwnerEmail === email)
    );

  const isOwnedByStudent = (req, email) =>
    Boolean(
      (currentUser?.id && req?.studentId === currentUser.id) ||
        (email && req?.studentEmail && req.studentEmail === email)
    );

  const acceptFreelancerRequest = async (
    reqId,
    { totalPrice, totalPhases, advanceEnabled } = {}
  ) => {
    if (!currentUser) {
      showToast('Please log in first to manage project requests');
      openLoginPage('login');
      return;
    }
    try {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(reqId)}/accept`,
        {
          method: 'POST',
          body: {
            totalPrice: Math.max(1, Math.round(Number(totalPrice) || 149)),
            totalPhases: Math.min(5, Math.max(1, Math.round(Number(totalPhases) || 2))),
            advanceEnabled: Boolean(advanceEnabled),
          },
        }
      );
      if (res?.data?.project) {
        upsertProjectState(res.data.project);
      }
      showToast(
        res?.message || 'Project request accepted — communication & phases unlocked'
      );
    } catch (err) {
      showToast(err?.message || 'Could not accept project request.');
    }
  };

  const updateFreelancerRequest = async (reqId, patch = {}) => {
    if (!currentUser) {
      showToast('Please log in first to update project requests');
      openLoginPage('login');
      return;
    }
    const payload = {};
    if (patch.totalPrice !== undefined) {
      payload.totalPrice = Math.max(1, Math.round(Number(patch.totalPrice) || 149));
    }
    if (patch.totalPhases !== undefined) {
      payload.totalPhases = Math.min(
        5,
        Math.max(1, Math.round(Number(patch.totalPhases) || 2))
      );
    }
    if (typeof patch.advanceEnabled === 'boolean') {
      payload.advanceEnabled = patch.advanceEnabled;
    }
    if (Object.keys(payload).length === 0) return;

    try {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(reqId)}/terms`,
        {
          method: 'PATCH',
          body: payload,
        }
      );
      if (res?.data?.project) {
        upsertProjectState(res.data.project);
      }
    } catch (err) {
      showToast(err?.message || 'Could not update project terms.');
    }
  };

  const completeNextRequestPhase = async (reqId) => {
    if (!currentUser) {
      showToast('Please log in first to update project milestones');
      openLoginPage('login');
      return;
    }
    try {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(reqId)}/phases/complete`,
        {
          method: 'POST',
        }
      );
      if (res?.data?.project) {
        upsertProjectState(res.data.project);
      }
      showToast(res?.message || 'Project milestone updated');
    } catch (err) {
      showToast(err?.message || 'Could not update milestone right now.');
    }
  };

  const addRequestChatNote = async (reqId, text) => {
    if (!currentUser) {
      showToast('Please log in first to send messages');
      openLoginPage('login');
      return;
    }
    const clean = String(text || '').trim();
    if (!clean) return;
    try {
      await apiRequest(`/projects/${encodeURIComponent(reqId)}/messages`, {
        method: 'POST',
        body: { text: clean },
      });
    } catch (err) {
      showToast(err?.message || 'Could not send message.');
    }
  };

  // TEMPORARY: Payment flow bypassed so real ZIP upload/download & My Projects flow can be tested.
  // Replace payRequestFinal with Razorpay order + HMAC verification before accepting real payments.
  const payRequestAdvance = () => {
    showToast(
      'Advance payment is bypassed for now — complete all phases to unlock the project ZIP.'
    );
  };

  const payRequestFinal = async (reqId) => {
    if (!currentUser || !reqId) return false;
    try {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(reqId)}/complete-bypass`,
        { method: 'POST' }
      );
      if (res?.data?.project) {
        upsertProjectState(res.data.project);
      }
      showToast(
        res?.message ||
          'Project completed (payment bypassed for now) — ZIP download unlocked!'
      );
      return true;
    } catch (err) {
      showToast(
        err?.message || 'Could not complete project right now. Please try again.'
      );
      return false;
    }
  };

  const finalizePostAuth = () => {
    const dest =
      authModalRedirect ||
      (pathname === '/login' ? resolvePostAuthDestination() : null);
    setAuthModalOpen(false);
    setAuthModalRedirect(null);
    if (dest && dest !== pathname) {
      pushRoute(dest);
    }
  };

  const mergeBackendUser = (apiUser) => {
    if (['ambassador', 'co_developer', 'manager'].includes(apiUser?.role)) {
      return {
        ...apiUser,
        authSource: 'backend',
      };
    }
    const normalizedEmail = (apiUser?.email || '').trim().toLowerCase();
    const matchedFreelancer = freelancers.find(
      (f) => f.ownerEmail && f.ownerEmail === normalizedEmail
    );
    return {
      ...apiUser,
      authSource: 'backend',
      ...(matchedFreelancer
        ? { role: 'freelancer', freelancerProfile: matchedFreelancer }
        : {}),
    };
  };

  const handleAuthSubmit = async (e, accountType = null) => {
    e.preventDefault();
    setAuthError('');
    const normalizedEmail = authForm.email.trim().toLowerCase();
    if (!normalizedEmail || !authForm.password) {
      showToast('Please enter your email and password.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: {
          email: normalizedEmail,
          password: authForm.password,
          ...(accountType === 'student' || accountType === 'user'
            ? { accountType }
            : {}),
        },
      });
      const signedInUser = mergeBackendUser(res?.data?.user);
      setCurrentUser(signedInUser);
      saveJsonStorage('fyvora_current_user', signedInUser);
      setAuthForm((prev) => ({ ...prev, password: '' }));
      showToast(`Signed in as ${signedInUser.name}`);
      finalizePostAuth();
    } catch (err) {
      showToast(err?.message || 'Unable to sign in. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleDirectLogin = async (accountType = null) => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const redirectAfter =
        authModalRedirect ||
        (pathname && pathname !== '/login' && pathname !== '/auth/callback'
          ? pathname
          : '/');
      await startSupabaseGoogleLogin({ redirectAfter, accountType });
    } catch (err) {
      setAuthBusy(false);
      showToast(err?.message || 'Unable to start Google Sign-In right now.');
    }
  };

  const completeGoogleLogin = async (supabaseAccessToken, accountType = null) => {
    setAuthBusy(true);
    try {
      const res = await apiRequest('/auth/google', {
        method: 'POST',
        body: {
          supabaseAccessToken,
          ...(accountType === 'student' || accountType === 'user'
            ? { accountType }
            : {}),
        },
      });
      const signedInUser = mergeBackendUser(res?.data?.user);
      setCurrentUser(signedInUser);
      saveJsonStorage('fyvora_current_user', signedInUser);
      setAuthModalOpen(false);
      setAuthModalRedirect(null);
      const skipKey = `fyvora_skip_set_password_${signedInUser.id || signedInUser.email}`;
      let skipped = false;
      try {
        skipped = window.sessionStorage.getItem(skipKey) === '1';
      } catch {
        skipped = false;
      }
      if (signedInUser.hasPassword === false && !skipped) {
        setSetPasswordModalOpen(true);
        showToast(`Signed in as ${signedInUser.name} — set a password if you'd like email login`);
      } else {
        showToast(`Welcome, ${signedInUser.name}! Signed in with Google`);
      }
      return true;
    } catch (err) {
      showToast(err?.message || 'Google Sign-In verification failed.');
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const openSetPasswordModal = () => {
    setSetPasswordModalOpen(true);
  };

  const skipSetPasswordModal = () => {
    if (currentUser?.id || currentUser?.email) {
      try {
        window.sessionStorage.setItem(
          `fyvora_skip_set_password_${currentUser.id || currentUser.email}`,
          '1'
        );
      } catch {
        // Ignore storage errors
      }
    }
    setSetPasswordModalOpen(false);
  };

  const handleSetInitialPassword = async ({ newPassword, confirmPassword }) => {
    if (!newPassword || newPassword.length < 8) {
      showToast('Password must be at least 8 characters long.');
      return false;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.');
      return false;
    }
    setAuthBusy(true);
    try {
      const res = await apiRequest('/auth/set-password', {
        method: 'POST',
        body: { newPassword },
      });
      const updatedUser = mergeBackendUser(res?.data?.user || currentUser);
      const nextUser = { ...updatedUser, hasPassword: true };
      setCurrentUser(nextUser);
      saveJsonStorage('fyvora_current_user', nextUser);
      setSetPasswordModalOpen(false);
      showToast(
        res?.message ||
          'Password saved. You can now sign in with Google or email & password.'
      );
      return true;
    } catch (err) {
      showToast(err?.message || 'Unable to save password right now.');
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRequestResetOtp = async (rawEmail) => {
    const email = String(rawEmail || '').trim().toLowerCase();
    if (!email) {
      showToast('Please enter your registered email address.');
      return { ok: false };
    }
    setAuthBusy(true);
    try {
      const res = await apiRequest('/auth/forgot-password/request-otp', {
        method: 'POST',
        body: { email },
      });
      showToast(
        res?.message ||
          'If an account exists for this email, a 6-digit OTP has been sent.'
      );
      return {
        ok: true,
        resendCooldownSeconds: res?.data?.resendCooldownSeconds || 60,
      };
    } catch (err) {
      showToast(err?.message || 'Could not send OTP right now.');
      return { ok: false };
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyResetOtp = async (rawEmail, rawOtp) => {
    const email = String(rawEmail || '').trim().toLowerCase();
    const otp = String(rawOtp || '').replace(/\D/g, '').slice(0, 6);
    if (otp.length !== 6) {
      showToast('Please enter the 6-digit OTP sent to your email.');
      return { ok: false };
    }
    setAuthBusy(true);
    try {
      const res = await apiRequest('/auth/forgot-password/verify-otp', {
        method: 'POST',
        body: { email, otp },
      });
      showToast(res?.message || 'OTP verified. Set your new password.');
      return { ok: true, resetToken: res?.data?.resetToken || '' };
    } catch (err) {
      showToast(err?.message || 'Invalid or expired OTP.');
      return { ok: false };
    } finally {
      setAuthBusy(false);
    }
  };

  const handleConfirmResetPassword = async ({
    email: rawEmail,
    resetToken,
    newPassword,
    confirmPassword,
  }) => {
    if (!newPassword || newPassword.length < 8) {
      showToast('Password must be at least 8 characters long.');
      return false;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.');
      return false;
    }
    setAuthBusy(true);
    try {
      const res = await apiRequest('/auth/forgot-password/reset', {
        method: 'POST',
        body: {
          email: String(rawEmail || '').trim().toLowerCase(),
          resetToken,
          newPassword,
        },
      });
      showToast(
        res?.message || 'Password updated. Please sign in with your new password.'
      );
      return true;
    } catch (err) {
      showToast(err?.message || 'Unable to reset password.');
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveStudentInfo = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    if (studentForm.isStudent !== true && studentForm.isStudent !== false) {
      showToast('Please select whether you are a Student (Yes or No) first');
      return;
    }

    const updatedName = formatStudentName(studentForm.name) || '';
    if (updatedName.length < 2) {
      showToast('Please enter your full name');
      return;
    }

    if (studentForm.isStudent === false) {
      const resolvedOrg =
        String(studentForm.organizationName || '').trim() || DEFAULT_USER_ORGANIZATION;
      const rawExp =
        studentForm.yearsOfExperience === '' ||
        studentForm.yearsOfExperience === null ||
        studentForm.yearsOfExperience === undefined
          ? 0
          : Number(studentForm.yearsOfExperience);
      if (!Number.isFinite(rawExp) || rawExp < 0 || rawExp > 60) {
        showToast('Years of experience must be a number between 0 and 60');
        return;
      }

      setStudentSaving(true);
      try {
        let savedUser = {
          ...currentUser,
          name: updatedName,
          isStudent: false,
          stream: '',
          college: '',
          hostel: '',
          branch: '',
          year: '',
          admissionYear: null,
          passoutYear: null,
          yearBranch: '',
          organizationName: resolvedOrg,
          yearsOfExperience: rawExp,
          experienceLabel: formatExperienceLabel(rawExp),
          studentCompleted: true,
        };

        if (currentUser.authSource === 'backend') {
          const res = await apiRequest('/users/me', {
            method: 'PATCH',
            body: {
              name: updatedName,
              isStudent: false,
              organizationName: resolvedOrg,
              yearsOfExperience: rawExp,
              studentCompleted: true,
            },
          });
          if (res?.data?.user) {
            savedUser = {
              ...mergeBackendUser(res.data.user),
              isStudent: false,
              hostel: '',
              yearBranch: '',
            };
          }
        }

        const normalizedEmail = (savedUser.email || '').trim().toLowerCase();
        if (normalizedEmail) {
          setRegisteredUsers((prev) =>
            saveRegisteredUserRecord(prev, normalizedEmail, savedUser)
          );
        }
        setCurrentUser(savedUser);
        saveJsonStorage('fyvora_current_user', savedUser);
        showToast('User details saved — Store & freelancer registration unlocked');
      } catch (err) {
        showToast(
          err?.message || 'Unable to save your details right now. Please try again.'
        );
      } finally {
        setStudentSaving(false);
      }
      return;
    }

    const resolvedStream =
      studentForm.stream === 'Other'
        ? String(studentForm.customStream || '').trim()
        : String(studentForm.stream || '').trim();
    const collegeClean = String(studentForm.college || '').trim();
    const resolvedBranch =
      studentForm.stream === 'Other' || studentForm.branch === 'Other'
        ? String(studentForm.customBranch || '').trim()
        : String(studentForm.branch || '').trim();
    const admYear = Number(studentForm.admissionYear);
    const passYear = Number(studentForm.passoutYear);

    if (!resolvedStream || !collegeClean || !resolvedBranch) {
      showToast('Please complete Stream, College Name, and Branch');
      return;
    }
    if (!Number.isInteger(admYear) || !Number.isInteger(passYear) || admYear < 1990 || passYear > 2110) {
      showToast('Please select both Admission Year and Passout Year');
      return;
    }
    if (passYear < admYear) {
      showToast('Passout Year cannot be earlier than Admission Year');
      return;
    }

    const resolvedYear = computeStudentYearLabel({
      admissionYear: admYear,
      passoutYear: passYear,
    });
    const yearBranch = `${resolvedYear} ${resolvedBranch}`;

    setStudentSaving(true);
    try {
      let savedUser = {
        ...currentUser,
        name: updatedName,
        isStudent: true,
        stream: resolvedStream,
        college: collegeClean,
        hostel: collegeClean,
        branch: resolvedBranch,
        year: resolvedYear,
        admissionYear: admYear,
        passoutYear: passYear,
        yearBranch,
        organizationName: '',
        yearsOfExperience: null,
        experienceLabel: '',
        studentCompleted: true,
      };

      if (currentUser.authSource === 'backend') {
        const res = await apiRequest('/users/me', {
          method: 'PATCH',
          body: {
            name: updatedName,
            isStudent: true,
            stream: resolvedStream,
            college: collegeClean,
            branch: resolvedBranch,
            year: resolvedYear,
            admissionYear: admYear,
            passoutYear: passYear,
            studentCompleted: true,
          },
        });
        if (res?.data?.user) {
          savedUser = {
            ...mergeBackendUser(res.data.user),
            isStudent: true,
            hostel: collegeClean,
            yearBranch,
          };
        }
      }

      const normalizedEmail = (savedUser.email || '').trim().toLowerCase();
      if (normalizedEmail) {
        setRegisteredUsers((prev) =>
          saveRegisteredUserRecord(prev, normalizedEmail, savedUser)
        );
      }
      setCurrentUser(savedUser);
      saveJsonStorage('fyvora_current_user', savedUser);

      if (savedUser.role === 'freelancer' && normalizedEmail) {
        setFreelancers((prev) =>
          prev.map((f) =>
            f.ownerEmail === normalizedEmail
              ? {
                  ...f,
                  name: updatedName,
                  college: collegeClean,
                  branch: yearBranch,
                  hostel: `${collegeClean} • Replies in ${freelancerForm.responseTime || '~15m'}`,
                }
              : f
          )
        );
      }

      showToast('Student information saved — Store purchases unlocked');
    } catch (err) {
      showToast(
        err?.message || 'Unable to save student details right now. Please try again.'
      );
    } finally {
      setStudentSaving(false);
    }
  };

  const handleUploadFreelancerAvatar = async (dataUrl) => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      return null;
    }
    const res = await apiRequest('/freelancers/me/avatar', {
      method: 'POST',
      body: { dataUrl },
    });
    const uploadedUrl = res?.data?.avatarUrl || '';
    if (uploadedUrl) {
      const normalizedEmail = (currentUser.email || '').trim().toLowerCase();
      setFreelancerForm((prev) => ({ ...prev, avatar: uploadedUrl }));
      setFreelancers((prev) =>
        prev.map((f) =>
          f.isMine ||
          (currentUser.freelancerProfile?.id && f.id === currentUser.freelancerProfile.id) ||
          (normalizedEmail && f.ownerEmail === normalizedEmail)
            ? { ...f, avatar: uploadedUrl, avatarUrl: uploadedUrl }
            : f
        )
      );
      setCurrentUser((prev) =>
        prev && prev.freelancerProfile
          ? {
              ...prev,
              freelancerProfile: {
                ...prev.freelancerProfile,
                avatar: uploadedUrl,
                avatarUrl: uploadedUrl,
              },
            }
          : prev
      );
    }
    return uploadedUrl;
  };

  const handleRemoveFreelancerAvatar = async () => {
    if (!currentUser || currentUser.authSource !== 'backend') return;
    await apiRequest('/freelancers/me/avatar', { method: 'DELETE' });
    setFreelancerForm((prev) => ({ ...prev, avatar: '' }));
  };

  const handleUploadFreelancerThumbnail = async (dataUrl, { roleScoped = false } = {}) => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      return null;
    }
    const res = await apiRequest('/freelancers/me/thumbnail', {
      method: 'POST',
      body: { dataUrl, roleScoped },
    });
    const uploadedUrl = res?.data?.thumbnailUrl || '';
    if (uploadedUrl && !roleScoped) {
      const normalizedEmail = (currentUser.email || '').trim().toLowerCase();
      setFreelancerForm((prev) => ({ ...prev, thumbnail: uploadedUrl }));
      setFreelancers((prev) =>
        prev.map((f) =>
          f.isMine ||
          (currentUser.freelancerProfile?.id && f.id === currentUser.freelancerProfile.id) ||
          (normalizedEmail && f.ownerEmail === normalizedEmail)
            ? { ...f, thumbnail: uploadedUrl, thumbnailUrl: uploadedUrl }
            : f
        )
      );
      setCurrentUser((prev) =>
        prev && prev.freelancerProfile
          ? {
              ...prev,
              freelancerProfile: {
                ...prev.freelancerProfile,
                thumbnail: uploadedUrl,
                thumbnailUrl: uploadedUrl,
              },
            }
          : prev
      );
    }
    return uploadedUrl;
  };

  const handleRemoveFreelancerThumbnail = async () => {
    if (!currentUser || currentUser.authSource !== 'backend') return;
    await apiRequest('/freelancers/me/thumbnail', { method: 'DELETE' });
    setFreelancerForm((prev) => ({ ...prev, thumbnail: '' }));
  };

  const handleUploadStudentId = async (dataUrl, { govtIdType } = {}) => {
    if (!currentUser || currentUser.authSource !== 'backend') {
      return null;
    }
    const isNonStudent = currentUser.isStudent === false;
    const body = {
      dataUrl,
      ...(isNonStudent && govtIdType ? { govtIdType } : {}),
    };
    const res = await apiRequest('/freelancers/me/student-id', {
      method: 'POST',
      body,
    });
    const previewUrl = res?.data?.previewUrl || '';
    const savedGovtType = res?.data?.govtIdType || govtIdType || '';
    setFreelancerForm((prev) => ({
      ...prev,
      hasStudentId: true,
      studentIdPreviewUrl: previewUrl,
      ...(savedGovtType ? { govtIdType: savedGovtType } : {}),
    }));
    setCurrentUser((prev) =>
      prev
        ? {
            ...prev,
            hasStudentId: true,
            ...(savedGovtType ? { govtIdType: savedGovtType } : {}),
          }
        : prev
    );
    return previewUrl;
  };

  const handleRemoveStudentId = async () => {
    if (!currentUser || currentUser.authSource !== 'backend') return;
    await apiRequest('/freelancers/me/student-id', { method: 'DELETE' });
    setFreelancerForm((prev) => ({
      ...prev,
      hasStudentId: false,
      studentIdPreviewUrl: '',
    }));
    setCurrentUser((prev) =>
      prev ? { ...prev, hasStudentId: false, govtIdType: '' } : prev
    );
  };

  const handleRegisterFreelancer = async (e) => {
    e.preventDefault();
    if (!currentUser?.studentCompleted) {
      showToast('Please save your basic account details first before registering as a freelancer');
      return;
    }
    if (!freelancerForm.hasStudentId) {
      showToast(
        currentUser.isStudent === false
          ? 'Step 1: Please upload your Government ID (Aadhaar, Voter ID, or Driving Licence) first'
          : 'Step 1: Please upload your Student ID card first'
      );
      return;
    }

    const desiredCount = Math.min(5, Math.max(1, Number(freelancerForm.roleCount) || 1));
    const activeEntries = (freelancerForm.roleEntries || []).slice(0, desiredCount);
    if (activeEntries.length !== desiredCount) {
      showToast(`Please complete all ${desiredCount} role sections`);
      return;
    }

    const seenDomains = new Set();
    const cleanedEntries = [];
    for (let idx = 0; idx < activeEntries.length; idx += 1) {
      const entry = activeEntries[idx];
      const domainOpt = getFreelancerDomainOption(entry?.domain);
      if (!domainOpt) {
        showToast(`Role ${idx + 1}: Please select a domain`);
        return;
      }
      if (seenDomains.has(domainOpt.domain)) {
        showToast(`Role ${idx + 1}: Choose a different domain (no duplicates)`);
        return;
      }
      seenDomains.add(domainOpt.domain);

      const roleTitle = String(entry?.role || '').trim();
      if (roleTitle.length < 2) {
        showToast(`Role ${idx + 1}: Please enter a Role Title`);
        return;
      }

      const rawServices = Array.isArray(entry?.services) ? entry.services : [];
      if (rawServices.length === 0) {
        showToast(`Role ${idx + 1}: Select at least one service/specialist`);
        return;
      }

      const cleanedServices = [];
      for (const svc of rawServices) {
        const priceNum = Number(String(svc?.price ?? '').replace(/\D/g, ''));
        if (!Number.isFinite(priceNum) || priceNum < 49) {
          showToast(
            `Role ${idx + 1}: Enter a valid price (minimum ₹49) for "${svc?.name}"`
          );
          return;
        }
        cleanedServices.push({
          name: String(svc.name).trim(),
          price: Math.round(priceNum),
        });
      }

      const safeRoleThumb =
        entry?.thumbnailUrl &&
        (String(entry.thumbnailUrl).startsWith('/') ||
          /^https:\/\//i.test(String(entry.thumbnailUrl)))
          ? String(entry.thumbnailUrl).trim()
          : '';
      cleanedEntries.push({
        domain: domainOpt.domain,
        categoryId: domainOpt.id,
        role: roleTitle,
        bio: String(entry?.bio || '').trim(),
        thumbnailUrl: safeRoleThumb,
        services: cleanedServices,
        startingPrice: Math.min(...cleanedServices.map((s) => s.price)),
      });
    }

    const requiredSkills = freelancerForm.skills.slice(0, 3).map((s) => s.trim());

    if (
      !freelancerForm.bio.trim() ||
      freelancerForm.bio.trim().length < 10 ||
      requiredSkills.some((s) => !s)
    ) {
      showToast('Please fill Description (min 10 chars) and 3 compulsory Skills');
      return;
    }

    const rawExperiences = Array.isArray(freelancerForm.workExperiences)
      ? freelancerForm.workExperiences
      : [];
    const cleanWorkExperiences = [];
    for (let i = 0; i < rawExperiences.length; i += 1) {
      const exp = rawExperiences[i];
      const roleTitle = String(exp?.role || '').trim();
      const company = String(exp?.company || '').trim();
      const positionType = exp?.positionType === 'Job' ? 'Job' : 'Internship';
      const startDate = String(exp?.startDate || '').trim();
      const isCurrent = Boolean(exp?.isCurrent);
      const endDate = isCurrent ? '' : String(exp?.endDate || '').trim();

      if (roleTitle.length < 2) {
        showToast(`Work Experience ${i + 1}: Please enter a role title`);
        return;
      }
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startDate)) {
        showToast(`Work Experience ${i + 1}: Please select a valid start month`);
        return;
      }
      if (!isCurrent) {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(endDate)) {
          showToast(`Work Experience ${i + 1}: Select an end date or check "Present"`);
          return;
        }
        if (endDate < startDate) {
          showToast(`Work Experience ${i + 1}: End date cannot be before start date`);
          return;
        }
      }
      cleanWorkExperiences.push({
        positionType,
        role: roleTitle,
        company,
        startDate,
        isCurrent,
        endDate: isCurrent ? null : endDate,
      });
    }

    const primaryEntry = cleanedEntries[0];
    const allCategories = Array.from(new Set(cleanedEntries.map((r) => r.categoryId)));
    const allSpecialists = Array.from(
      new Set(cleanedEntries.flatMap((r) => r.services.map((s) => s.name)))
    );
    const servicePrices = {};
    cleanedEntries.forEach((r) => {
      r.services.forEach((s) => {
        servicePrices[s.name] = s.price;
      });
    });
    const globalMinPrice = Math.min(...cleanedEntries.map((r) => r.startingPrice));
    const cleanSkills = freelancerForm.skills.map((s) => s.trim()).filter(Boolean).slice(0, 5);
    const resolvedSpecialistText = primaryEntry.services.map((s) => s.name).join(', ');
    const normalizedEmail = (currentUser.email || '').trim().toLowerCase();
    const safeAvatarUrl =
      freelancerForm.avatar &&
      (freelancerForm.avatar.startsWith('/') ||
        /^https:\/\//i.test(freelancerForm.avatar))
        ? freelancerForm.avatar
        : '';
    const safeThumbnailUrl =
      freelancerForm.thumbnail &&
      (freelancerForm.thumbnail.startsWith('/') ||
        /^https:\/\//i.test(freelancerForm.thumbnail))
        ? freelancerForm.thumbnail
        : '';

    setFreelancerSaving(true);
    try {
      let cardProfile = null;

      if (currentUser.authSource === 'backend') {
        const res = await apiRequest('/freelancers/me', {
          method: 'PUT',
          body: {
            roleCount: desiredCount,
            roleEntries: cleanedEntries.map((r) => ({
              domain: r.domain,
              role: r.role,
              bio: r.bio,
              thumbnailUrl: r.thumbnailUrl || '',
              services: r.services,
            })),
            role: primaryEntry.role,
            domain: primaryEntry.domain,
            specialistIn: resolvedSpecialistText,
            customCategories: allCategories,
            customCoreSkills: allSpecialists,
            portfolioUrl: freelancerForm.portfolioUrl || '',
            telegramUrl: freelancerForm.telegramUrl || '',
            linkedinUrl: freelancerForm.linkedinUrl || '',
            avatarUrl: safeAvatarUrl,
            thumbnailUrl: primaryEntry.thumbnailUrl || safeThumbnailUrl,
            responseTime: (freelancerForm.responseTime || '~15m').replace(/\s*mins$/i, 'm'),
            startingPrice: globalMinPrice,
            bio: freelancerForm.bio.trim(),
            skills: cleanSkills,
            workExperiences: cleanWorkExperiences,
          },
        });
        if (res?.data?.profile) {
          cardProfile = {
            ...res.data.profile,
            ownerEmail: normalizedEmail,
            status: 'On Campus',
          };
        }
      }

      if (!cardProfile) {
        const existingCard = freelancers.find(
          (f) => f.ownerEmail && f.ownerEmail === normalizedEmail
        );
        cardProfile = {
          ...buildFreelancerProfile({
            id: existingCard?.id,
            ownerEmail: normalizedEmail,
            name: currentUser.name,
            college: currentUser.college,
            branch:
              currentUser.yearBranch || `${currentUser.year} ${currentUser.branch}`,
            role: primaryEntry.role,
            domain: primaryEntry.domain,
            specialistIn: resolvedSpecialistText,
            customCategories: allCategories,
            customCoreSkills: allSpecialists,
            portfolioUrl: freelancerForm.portfolioUrl,
            telegramUrl: freelancerForm.telegramUrl,
            linkedinUrl: freelancerForm.linkedinUrl,
            avatar: freelancerForm.avatar,
            thumbnail: freelancerForm.thumbnail,
            status: 'On Campus',
            responseTime: freelancerForm.responseTime,
            startingPrice: String(globalMinPrice),
            bio: freelancerForm.bio,
            skills: freelancerForm.skills,
            workExperiences: cleanWorkExperiences,
            projects: existingCard?.projects ?? 0,
            rating: existingCard?.rating ?? 5.0,
            kudos: existingCard?.kudos ?? 0,
          }),
          roleCount: desiredCount,
          roleEntries: cleanedEntries,
          servicePrices,
        };
      }

      setFreelancers((prev) => {
        if (cardProfile.verificationStatus !== 'verified') {
          return prev.filter(
            (f) =>
              f.id !== cardProfile.id &&
              !(f.ownerEmail && f.ownerEmail === normalizedEmail)
          );
        }
        const existsIdx = prev.findIndex(
          (f) =>
            f.id === cardProfile.id ||
            (f.ownerEmail && f.ownerEmail === normalizedEmail)
        );
        const next =
          existsIdx >= 0
            ? prev.map((f, idx) => (idx === existsIdx ? cardProfile : f))
            : [cardProfile, ...prev];
        return next;
      });

      const updatedUser = {
        ...currentUser,
        role: currentUser.role === 'admin' ? 'admin' : 'freelancer',
        freelancerProfile: cardProfile,
      };

      if (normalizedEmail) {
        setRegisteredUsers((prev) =>
          saveRegisteredUserRecord(prev, normalizedEmail, updatedUser)
        );
      }
      setFreelancerForm((p) => ({
        ...p,
        roleCount: desiredCount,
        roleEntries: cleanedEntries.map((r) => ({
          domain: r.domain,
          role: r.role,
          bio: r.bio,
          thumbnailUrl: r.thumbnailUrl || '',
          services: r.services.map((s) => ({
            name: s.name,
            price: String(s.price),
          })),
        })),
        role: primaryEntry.role,
        domain: primaryEntry.domain,
        specialistIn: resolvedSpecialistText,
        customCoreSkills: allSpecialists,
        startingPrice: String(globalMinPrice),
        status: 'On Campus',
        avatar: cardProfile.avatar || p.avatar,
        thumbnail: cardProfile.thumbnailUrl || cardProfile.thumbnail || p.thumbnail,
      }));
      setDomainSelectOpen(false);
      setSpecialistSelectOpen(false);
      setCurrentUser(updatedUser);
      saveJsonStorage('fyvora_current_user', updatedUser);
      showToast(
        cardProfile.verificationStatus === 'verified'
          ? 'Freelancer profile updated'
          : 'Submitted! Your account is under verification.'
      );
    } catch (err) {
      showToast(
        err?.message || 'Could not save freelancer profile right now. Please try again.'
      );
    } finally {
      setFreelancerSaving(false);
    }
  };

  const updateFreelancerAvailability = async ({ responseTime }) => {
    const nextStatus = 'On Campus';
    const nextReply = (
      responseTime ||
      freelancerForm.responseTime ||
      '~15m'
    ).replace(/\s*mins$/i, 'm');

    setFreelancerForm((prev) => ({
      ...prev,
      status: nextStatus,
      responseTime: nextReply,
    }));

    if (!currentUser) return;
    if (currentUser.authSource === 'backend' && currentUser.role === 'freelancer') {
      await apiRequest('/freelancers/me/response-time', {
        method: 'PATCH',
        body: { responseTime: nextReply },
      }).catch(() => {});
    }

    const normalizedEmail = (currentUser.email || '').trim().toLowerCase();
    const existingCard =
      freelancers.find(
        (f) => f.ownerEmail && f.ownerEmail === normalizedEmail
      ) || currentUser.freelancerProfile;

    if (existingCard) {
      const parsed = parseHostelInfo(existingCard.hostel);
      const collegeHall =
        existingCard.college ||
        parsed.hall ||
        currentUser.college ||
        'University Campus';
      const updatedHostel = `${collegeHall} • Replies in ${nextReply}`;
      const updatedCard = {
        ...existingCard,
        status: nextStatus,
        hostel: updatedHostel,
      };

      setFreelancers((prev) => {
        const idx = prev.findIndex(
          (f) =>
            f.id === existingCard.id ||
            (f.ownerEmail && f.ownerEmail === normalizedEmail)
        );
        const next =
          idx >= 0
            ? prev.map((f, i) => (i === idx ? updatedCard : f))
            : [updatedCard, ...prev];
        return next;
      });

      const updatedUser = {
        ...currentUser,
        freelancerProfile: updatedCard,
      };
      if (normalizedEmail) {
        setRegisteredUsers((prev) =>
          saveRegisteredUserRecord(prev, normalizedEmail, updatedUser)
        );
      }
      setCurrentUser(updatedUser);
      saveJsonStorage('fyvora_current_user', updatedUser);
    }

    showToast(`Reply time updated to ${nextReply}`);
  };

  const handleDeleteAccount = async (confirmText = '') => {
    if (!currentUser) return false;
    const email = (currentUser.email || '').trim().toLowerCase();
    const ongoingCount = freelancerRequests.filter((r) => {
      if (!r || r.finalPaid) return false;
      if (currentUser.role === 'freelancer') {
        return (
          (currentUser.id && r.freelancerUserId === currentUser.id) ||
          (Boolean(r.freelancerOwnerEmail) && r.freelancerOwnerEmail === email)
        );
      }
      return (
        (currentUser.id && r.studentId === currentUser.id) ||
        (Boolean(r.studentEmail) && r.studentEmail === email)
      );
    }).length;

    if (ongoingCount > 0) {
      showToast(
        'You cannot delete your account while a project is still in progress.'
      );
      return false;
    }

    if (String(confirmText || '').trim().toUpperCase() !== 'DELETE') {
      showToast('Please type DELETE to confirm account deletion.');
      return false;
    }

    setAccountDeleting(true);
    try {
      if (currentUser.authSource === 'backend') {
        await apiRequest('/users/me', {
          method: 'DELETE',
          body: {
            confirmText: 'DELETE',
            hasActiveProjects: false,
          },
        });
      }

      // Clean up deleted user's local records and remove their live freelancer card if applicable
      const deletedUserId = currentUser?.id || '';
      const deletedFreelancerId = currentUser?.freelancerProfile?.id || '';
      if (email) {
        const pruneKey = (storageKey) => {
          const map = loadJsonStorage(storageKey, {});
          if (map && typeof map === 'object' && !Array.isArray(map)) {
            const next = { ...map };
            delete next[email];
            saveJsonStorage(storageKey, next);
          }
        };
        pruneKey('fyvora_cart_by_user');
        pruneKey('fyvora_registered_users');
        pruneKey('fyvora_purchased_products');
        pruneKey('fyvora_my_projects_by_user');

        setMyProjectsByUser((prev) => {
          const next = { ...prev };
          delete next[email];
          return next;
        });
        setPurchasedByUser((prev) => {
          const next = { ...prev };
          delete next[email];
          return next;
        });
      }

      if (deletedUserId || email) {
        try {
          if (deletedUserId) {
            window.sessionStorage.removeItem(
              `fyvora_skip_set_password_${deletedUserId}`
            );
          }
          if (email) {
            window.sessionStorage.removeItem(`fyvora_skip_set_password_${email}`);
          }
        } catch {
          // Ignore storage errors
        }
      }

      updateRequestsList((prev) =>
        prev.filter((r) => {
          if (!r) return false;
          if (email && r.studentEmail === email) return false;
          if (email && r.freelancerOwnerEmail === email) return false;
          if (deletedFreelancerId && r.freelancerId === deletedFreelancerId) {
            return false;
          }
          return true;
        })
      );

      if (deletedFreelancerId || email) {
        setFreelancers((prev) =>
          prev.filter(
            (f) =>
              f.id !== deletedFreelancerId &&
              (!email || f.ownerEmail !== email)
          )
        );
      }

      Promise.allSettled([
        apiRequest('/freelancers?limit=10&offset=0', { skipAuthRefresh: true }),
        apiRequest('/freelancers/reviews', { skipAuthRefresh: true }),
        apiRequest('/feedback', { skipAuthRefresh: true }),
      ]).then(([flResult, revResult, fbResult]) => {
        if (
          flResult.status === 'fulfilled' &&
          Array.isArray(flResult.value?.data?.freelancers)
        ) {
          setFreelancers(flResult.value.data.freelancers);
          if (flResult.value?.data?.counts) {
            setFreelancerCategoryCounts(flResult.value.data.counts);
          }
          const pag = flResult.value?.data?.pagination;
          setFreelancersTotal(
            Number(pag?.total ?? flResult.value.data.freelancers.length)
          );
          setFreelancersHasMore(Boolean(pag?.hasMore));
        }
        const freelancerReviews =
          revResult.status === 'fulfilled' &&
          Array.isArray(revResult.value?.data?.reviews)
            ? revResult.value.data.reviews
            : [];
        const studentFeedback =
          fbResult.status === 'fulfilled' &&
          Array.isArray(fbResult.value?.data?.feedback)
            ? fbResult.value.data.feedback
            : [];
        const combined = [...studentFeedback, ...freelancerReviews].sort((a, b) => {
          const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
          const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
          return tb - ta;
        });
        setReviews(combined);
      });

      clearActiveUserSessionState();
      setMobileMenuOpen(false);
      setAccountMenuOpen(false);
      pushRoute('/');
      showToast('Your Fyvora account and all data have been permanently deleted.');
      return true;
    } catch (err) {
      showToast(
        err?.message || 'Could not delete your account right now. Please try again.'
      );
      return false;
    } finally {
      setAccountDeleting(false);
    }
  };

  const handleLogout = async () => {
    if (currentUser?.authSource === 'backend') {
      await apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    }
    clearActiveUserSessionState();
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    if (
      pathname.startsWith('/account') ||
      pathname.startsWith('/freelancers-chat') ||
      pathname.startsWith('/my-product') ||
      pathname.startsWith('/my-projects') ||
      pathname.startsWith('/wishlist') ||
      pathname.startsWith('/dev-portal') ||
      pathname.startsWith('/ambassador') ||
      pathname.startsWith('/co-developer') ||
      pathname.startsWith('/manager')
    ) {
      pushRoute('/');
    }
    showToast('Signed out of Fyvora');
  };

  // Layout Visibility Flags per Route
  const isHomeRoute = pathname === '/';
  const isAboutRoute = pathname.startsWith('/about');
  const isProductRoute =
    pathname.startsWith('/product') || pathname.includes('/product/');
  const isStoreCategoryRoute = pathname.startsWith('/store') && !isProductRoute;
  const isCustomTemplateRoute = pathname.startsWith('/custom-template');
  const isLoginRoute = pathname.startsWith('/login');
  const isAuthCallbackRoute = pathname.startsWith('/auth/callback');
  const isAccountRoute = pathname.startsWith('/account');
  const isFreelancersChatRoute = pathname.startsWith('/freelancers-chat');
  const isMyProductRoute = pathname.startsWith('/my-product');
  const isMyProjectsRoute = pathname.startsWith('/my-projects');
  const isDevPortalRoute = pathname.startsWith('/dev-portal');
  const isAmbassadorRoute = pathname.startsWith('/ambassador');
  const isCoDeveloperRoute = pathname.startsWith('/co-developer');
  const isManagerRoute = pathname.startsWith('/manager');
  const isPreviewRoute = pathname.startsWith('/preview');

  const showNavbar = isHomeRoute;
  const showFooter = isHomeRoute;
  const showFloatingCart =
    !isLoginRoute &&
    !isAuthCallbackRoute &&
    !isAccountRoute &&
    !isFreelancersChatRoute &&
    !isMyProductRoute &&
    !isMyProjectsRoute &&
    !isDevPortalRoute &&
    !isAmbassadorRoute &&
    !isCoDeveloperRoute &&
    !isManagerRoute &&
    !isProductRoute &&
    !isPreviewRoute &&
    currentUser &&
    totalItems > 0 &&
    !bagOpen &&
    !mobileMenuOpen;

  const isTransparentNav = isHomeRoute && !isScrolled && !mobileMenuOpen;
  const activeNavKey = isHomeRoute
    ? 'home'
    : isAboutRoute
      ? 'about'
      : isStoreCategoryRoute || isCustomTemplateRoute
        ? 'shop'
        : '';

  const isFreelancerAccount = currentUser?.role === 'freelancer';
  const normalizedUserEmail = (currentUser?.email || '').trim().toLowerCase();
  const currentUserId = currentUser?.id || '';
  const seenBadgeUserKey = currentUserId || normalizedUserEmail;

  // Hydrate per-user "seen" state for My Projects & Client Workspace / Freelancers (Chat) navbar badges
  useEffect(() => {
    if (!seenBadgeUserKey) {
      setSeenMenuBadges({ myProjects: [], workspace: {} });
      return;
    }
    const allSeen = loadJsonStorage('fyvora_seen_menu_badges_v1', {});
    const userSeen = allSeen?.[seenBadgeUserKey];
    if (userSeen && typeof userSeen === 'object') {
      setSeenMenuBadges({
        myProjects: Array.isArray(userSeen.myProjects) ? userSeen.myProjects : [],
        workspace:
          userSeen.workspace && typeof userSeen.workspace === 'object'
            ? userSeen.workspace
            : {},
      });
    } else {
      setSeenMenuBadges({ myProjects: [], workspace: {} });
    }
  }, [seenBadgeUserKey]);

  const persistSeenBadges = useCallback(
    (updater) => {
      if (!seenBadgeUserKey) return;
      setSeenMenuBadges((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        const allSeen = loadJsonStorage('fyvora_seen_menu_badges_v1', {});
        const safeMap =
          allSeen && typeof allSeen === 'object' && !Array.isArray(allSeen)
            ? { ...allSeen }
            : {};
        safeMap[seenBadgeUserKey] = next;
        saveJsonStorage('fyvora_seen_menu_badges_v1', safeMap);
        return next;
      });
    },
    [seenBadgeUserKey]
  );

  const visibleFreelancerRequests = useMemo(() => {
    if (!currentUser) return [];
    if (isFreelancerAccount) {
      return freelancerRequests.filter(
        (r) =>
          (currentUserId && r.freelancerUserId === currentUserId) ||
          (Boolean(r.freelancerOwnerEmail) &&
            r.freelancerOwnerEmail === normalizedUserEmail)
      );
    }
    return freelancerRequests.filter(
      (r) =>
        ((currentUserId && r.studentId === currentUserId) ||
          (Boolean(r.studentEmail) &&
            r.studentEmail === normalizedUserEmail)) &&
        !r.deletedByStudent
    );
  }, [
    currentUser,
    currentUserId,
    isFreelancerAccount,
    normalizedUserEmail,
    freelancerRequests,
  ]);

  const myProjects = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.authSource === 'backend') {
      return freelancerRequests
        .filter(
          (r) =>
            currentUserId &&
            r.studentId === currentUserId &&
            Boolean(r.finalPaid)
        )
        .map((r) => ({
          ...r,
          deliveredAt: r.deliveredAt || r.zipDownloadedAt || r.createdAtIso || '',
        }));
    }
    if (!normalizedUserEmail) return [];
    const saved = myProjectsByUser?.[normalizedUserEmail];
    return Array.isArray(saved) ? saved : [];
  }, [
    currentUser,
    currentUserId,
    normalizedUserEmail,
    freelancerRequests,
    myProjectsByUser,
  ]);

  const deliveredProjects = useMemo(() => {
    if (!currentUser || !isFreelancerAccount) return [];
    return freelancerRequests
      .filter(
        (r) =>
          ((currentUserId && r.freelancerUserId === currentUserId) ||
            (Boolean(r.freelancerOwnerEmail) &&
              r.freelancerOwnerEmail === normalizedUserEmail)) &&
          Boolean(r.finalPaid)
      )
      .map((r) => ({
        ...r,
        deliveredAt: r.deliveredAt || r.zipDownloadedAt || r.createdAtIso || '',
      }));
  }, [
    currentUser,
    currentUserId,
    normalizedUserEmail,
    isFreelancerAccount,
    freelancerRequests,
  ]);

  const activeProjectsCount = useMemo(() => {
    if (!currentUser) return 0;
    return freelancerRequests.filter((r) => {
      if (!r || r.finalPaid) return false;
      if (isFreelancerAccount) {
        return (
          (currentUserId && r.freelancerUserId === currentUserId) ||
          (Boolean(r.freelancerOwnerEmail) &&
            r.freelancerOwnerEmail === normalizedUserEmail)
        );
      }
      return (
        (currentUserId && r.studentId === currentUserId) ||
        (Boolean(r.studentEmail) && r.studentEmail === normalizedUserEmail)
      );
    }).length;
  }, [
    currentUser,
    currentUserId,
    normalizedUserEmail,
    isFreelancerAccount,
    freelancerRequests,
  ]);

  const getWorkspaceItemSignature = useCallback(
    (r) =>
      `${r.requestAccepted ? 1 : 0}|${r.completedPhases || 0}/${r.totalPhases || 0}|${
        r.finalPaid ? 1 : 0
      }|${r.hasUploadedZip ? 1 : 0}|${r.unreadCount || 0}`,
    []
  );

  const visibleActiveWorkspaceItems = useMemo(() => {
    const now = Date.now();
    return visibleFreelancerRequests.filter((r) => {
      if (!r || r.chatTerminated) return false;
      if (!r.finalPaid) return true;
      const exp = r.sessionExpiresAt
        ? new Date(r.sessionExpiresAt).getTime()
        : r.deliveredAt
          ? new Date(r.deliveredAt).getTime() + 40 * 60 * 1000
          : 0;
      return exp > now;
    });
  }, [visibleFreelancerRequests]);

  const currentMyProjectsList = isFreelancerAccount ? deliveredProjects : myProjects;

  const markMyProjectsSeen = useCallback(() => {
    if (!seenBadgeUserKey) return;
    const ids = currentMyProjectsList.map((p) => p?.id).filter(Boolean);
    if (ids.length === 0) return;
    persistSeenBadges((prev) => {
      const merged = Array.from(new Set([...(prev.myProjects || []), ...ids]));
      if (merged.length === (prev.myProjects || []).length) return prev;
      return { ...prev, myProjects: merged };
    });
  }, [seenBadgeUserKey, currentMyProjectsList, persistSeenBadges]);

  const markWorkspaceSeen = useCallback(() => {
    if (!seenBadgeUserKey) return;
    if (visibleActiveWorkspaceItems.length === 0) return;
    persistSeenBadges((prev) => {
      const nextMap = { ...(prev.workspace || {}) };
      let changed = false;
      visibleActiveWorkspaceItems.forEach((r) => {
        const sig = getWorkspaceItemSignature(r);
        if (nextMap[r.id] !== sig) {
          nextMap[r.id] = sig;
          changed = true;
        }
      });
      if (!changed) return prev;
      return { ...prev, workspace: nextMap };
    });
  }, [
    seenBadgeUserKey,
    visibleActiveWorkspaceItems,
    getWorkspaceItemSignature,
    persistSeenBadges,
  ]);

  // Clear menu notification badge immediately upon visiting My Projects or Client Workspace / Freelancers (Chat)
  useEffect(() => {
    if (pathname.startsWith('/my-projects')) {
      markMyProjectsSeen();
    } else if (pathname.startsWith('/freelancers-chat')) {
      markWorkspaceSeen();
    }
  }, [pathname, markMyProjectsSeen, markWorkspaceSeen]);

  const unseenMyProjectsCount = useMemo(() => {
    const seenSet = new Set(seenMenuBadges.myProjects || []);
    return currentMyProjectsList.filter((p) => p?.id && !seenSet.has(p.id)).length;
  }, [currentMyProjectsList, seenMenuBadges.myProjects]);

  const unseenWorkspaceCount = useMemo(() => {
    const seenMap = seenMenuBadges.workspace || {};
    return visibleActiveWorkspaceItems.filter(
      (r) => seenMap[r.id] !== getWorkspaceItemSignature(r)
    ).length;
  }, [visibleActiveWorkspaceItems, seenMenuBadges.workspace, getWorkspaceItemSignature]);

  const contextValue = {
    pathname,
    previousPath,
    products,
    productsLoading,
    refreshStoreProducts,
    freelancers,
    freelancersLoading,
    freelancersLoadingMore,
    freelancersTotal,
    freelancersHasMore,
    loadMoreHomeFreelancers,
    reviews,
    myRatingsByProject,
    myRatingsByFreelancer,
    myProductRatings,
    myFeedback,
    submitFreelancerRating,
    submitProductRating,
    categoryCounts,
    customCategoryCounts,
    heroQuery,
    setHeroQuery,
    purchasedProducts,
    purchasedProductIds,
    myProjects,
    deliveredProjects,
    activeProjectsCount,
    handleDeleteAccount,
    accountDeleting,
    recordProjectDownloaded,
    deleteStudentChat,
    terminateProjectChat,
    downloadProjectZip,
    markProjectThreadRead,
    upsertProjectState,
    wishlistedProducts,
    wishlistProducts,
    wishlistCount: wishlistProducts.length,
    cart,
    totalItems,
    bagOpen,
    setBagOpen,
    currentUser,
    authError,
    setAuthError,
    authForm,
    setAuthForm,
    studentForm,
    setStudentForm,
    freelancerForm,
    setFreelancerForm,
    domainSelectOpen,
    setDomainSelectOpen,
    specialistSelectOpen,
    setSpecialistSelectOpen,
    domainSelectRef,
    specialistSelectRef,
    isFreelancerModalOpen: !!selectedFreelancer,
    isFreelancerAccount,
    freelancerChatBlockedMsg: FREELANCER_CHAT_BLOCKED_MSG,
    freelancerRequests,
    visibleFreelancerRequests,
    hireTitle,
    setHireTitle,
    setSelectedFreelancer,
    openFreelancerDetailsPage,
    openMessageFreelancer,
    setHireMessage,
    goHome,
    goBack,
    openCategoryPage,
    openCustomTemplatePage,
    openProductPage,
    openLoginPage,
    openAuthModal: openLoginPage,
    closeAuthModal,
    authModalOpen,
    openManageAccountPage,
    openWishlistPage,
    openMyProductPage,
    openMyProjectsPage,
    openFreelancersChatPage,
    openAboutPage,
    openDevPortalPage,
    openAmbassadorPortalPage,
    openCoDeveloperPortalPage,
    openManagerPortalPage,
    toggleWishlist,
    downloadFreeProduct,
    addToCart,
    acceptFreelancerRequest,
    updateFreelancerRequest,
    completeNextRequestPhase,
    addRequestChatNote,
    payRequestAdvance,
    payRequestFinal,
    handleAuthSubmit,
    handleGoogleDirectLogin,
    completeGoogleLogin,
    handleRequestResetOtp,
    handleVerifyResetOtp,
    handleConfirmResetPassword,
    openSetPasswordModal,
    authBusy,
    handleSaveStudentInfo,
    studentSaving,
    handleRegisterFreelancer,
    freelancerSaving,
    handleUploadFreelancerAvatar,
    handleRemoveFreelancerAvatar,
    handleUploadFreelancerThumbnail,
    handleRemoveFreelancerThumbnail,
    handleUploadStudentId,
    handleRemoveStudentId,
    updateFreelancerAvailability,
    handleLogout,
    showToast,
  };

  return (
    <FyvoraContext.Provider value={contextValue}>
      <div className="min-h-screen bg-white text-slate-800 flex flex-col font-sans">
        {showNavbar && (
          <Navbar
            activePage={activeNavKey}
            isTransparentNav={isTransparentNav}
            isHeroGlass={isHomeRoute && !isScrolled}
            mobileMenuOpen={mobileMenuOpen}
            setMobileMenuOpen={setMobileMenuOpen}
            accountMenuOpen={accountMenuOpen}
            setAccountMenuOpen={setAccountMenuOpen}
            accountMenuRef={accountMenuRef}
            currentUser={currentUser}
            totalItems={totalItems}
            goHome={goHome}
            openLoginPage={openLoginPage}
            openManageAccountPage={openManageAccountPage}
            openWishlistPage={openWishlistPage}
            openMyProductPage={openMyProductPage}
            openMyProjectsPage={openMyProjectsPage}
            openFreelancersChatPage={openFreelancersChatPage}
            openAboutPage={openAboutPage}
            openDevPortalPage={openDevPortalPage}
            openAmbassadorPortalPage={openAmbassadorPortalPage}
            openCoDeveloperPortalPage={openCoDeveloperPortalPage}
            openManagerPortalPage={openManagerPortalPage}
            openCategoryPage={openCategoryPage}
            openCustomTemplatePage={openCustomTemplatePage}
            openFreelancerDetailsPage={openFreelancerDetailsPage}
            openProductPage={openProductPage}
            products={products}
            heroQuery={heroQuery}
            setHeroQuery={setHeroQuery}
            categoryCounts={categoryCounts}
            customCategoryCounts={customCategoryCounts}
            freelancers={freelancers}
            wishlistCount={wishlistProducts.length}
            purchasedCount={purchasedProducts.length}
            myProjectsCount={unseenMyProjectsCount}
            freelancerRequestCount={unseenWorkspaceCount}
            handleLogout={handleLogout}
            setBagOpen={setBagOpen}
          />
        )}

        {children}

        {showFooter && (
          <Footer
            currentUser={currentUser}
            openCategoryPage={openCategoryPage}
            openCustomTemplatePage={openCustomTemplatePage}
            goHome={goHome}
            openManageAccountPage={openManageAccountPage}
            openFreelancersChatPage={openFreelancersChatPage}
            openLoginPage={openLoginPage}
            openAboutPage={openAboutPage}
            myFeedback={myFeedback}
            onSubmitFeedback={submitStudentFeedback}
            showToast={showToast}
          />
        )}

        {(bagOpen || Boolean(checkoutOrder)) && (
          <ShoppingBagDrawer
            bagOpen={bagOpen}
            setBagOpen={setBagOpen}
            cart={cart}
            totalItems={totalItems}
            subtotal={subtotal}
            discount={discount}
            grandTotal={grandTotal}
            promoInput={promoInput}
            setPromoInput={setPromoInput}
            promoApplied={promoApplied}
            checkoutOrder={checkoutOrder}
            setCheckoutOrder={setCheckoutOrder}
            currentUser={currentUser}
            updateCartQty={updateCartQty}
            removeFromCart={removeFromCart}
            handleApplyPromo={handleApplyPromo}
            handleCheckout={handleCheckout}
            openMyProductPage={openMyProductPage}
            goHome={goHome}
            openManageAccountPage={openManageAccountPage}
          />
        )}

        {Boolean(selectedFreelancer) && (
          <MessageFreelancerModal
            selectedFreelancer={selectedFreelancer}
            hireTitle={hireTitle}
            setHireTitle={setHireTitle}
            hireMessage={hireMessage}
            setHireMessage={setHireMessage}
            onClose={() => {
              setSelectedFreelancer(null);
              setHireTitle('');
            }}
            onSubmit={handleSendHire}
          />
        )}

        {authModalOpen && (
          <AuthModal
            isOpen={authModalOpen}
            transparent={isHomeRoute && !isScrolled}
            authForm={authForm}
            setAuthForm={setAuthForm}
            isBusy={authBusy}
            onClose={closeAuthModal}
            onSubmit={handleAuthSubmit}
            onGoogleLogin={handleGoogleDirectLogin}
            onRequestResetOtp={handleRequestResetOtp}
            onVerifyResetOtp={handleVerifyResetOtp}
            onConfirmResetPassword={handleConfirmResetPassword}
          />
        )}

        {setPasswordModalOpen && !isAuthCallbackRoute && Boolean(currentUser) && (
          <SetPasswordModal
            isOpen={setPasswordModalOpen}
            userEmail={currentUser?.email}
            isBusy={authBusy}
            onSkip={skipSetPasswordModal}
            onSubmit={handleSetInitialPassword}
          />
        )}

        {showFloatingCart && (
          <FloatingCartButton
            isCategoryRoute={isStoreCategoryRoute}
            floatingCartRef={floatingCartRef}
            cartPos={cartPos}
            isDraggingCart={isDraggingCart}
            totalItems={totalItems}
            onPointerDown={handleFloatingCartPointerDown}
            onClick={handleFloatingCartClick}
          />
        )}

        {isBootLoading && <FyvoraEntranceLoader isExiting={isBootExiting} />}
        {!isBootLoading && isRouteLoading && <FyvoraLoader fullScreen />}
        <ToastNotification
          key={toastState?.id || 'idle'}
          message={toastState?.message || null}
          durationMs={3200}
          onClose={() => setToastState(null)}
        />
      </div>
    </FyvoraContext.Provider>
  );
}
