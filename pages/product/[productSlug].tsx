import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import Link from "next/link";
import {
 FiPlay,
 FiShoppingCart,
 FiHeart,
 FiTruck,
 FiShield,
 FiHeadphones,
 FiMinus,
 FiPlus,
 FiCheck,
 FiStar,
 FiChevronRight,
 FiPackage,
 FiSearch,
 FiMapPin,
 FiMessageCircle,
 FiShare2,
 FiClock,
 FiRotateCcw,
 FiShoppingBag,
 FiMenu,
 FiX,
 FiHome,
 FiChevronDown,
} from "react-icons/fi";
import { provinces } from "~/data/provices";
import { productData, type ProductDetail } from "~/data/products";
import { FaStar, FaStarHalfAlt } from "react-icons/fa";
import Image from "next/image";

const StarRating = ({ rating = 5 }: { rating?: number }) => {
 return (
  <div className="flex items-center gap-[2px] text-[#FFB800]">
   {Array.from({ length: 5 }).map((_, index) => {
    if (rating >= index + 1) {
     return <FaStar key={index} size={19} />;
    }

    if (rating > index) {
     return <FaStarHalfAlt key={index} size={19} />;
    }

    return <FaStar key={index} size={19} className="text-gray-300" />;
   })}
  </div>
 );
};

export default function ProductDetailPage() {
 console.log(productData);
 const router = useRouter();
 const { productSlug } = router.query;

 const currentSlug = typeof productSlug === "string" ? productSlug : "";

 const product = Array.isArray(productData) ? productData.find((item) => item.slug.trim() === currentSlug.trim()) : undefined;

 // Lấy danh sách hình ảnh sản phẩm
 const images = product?.images ?? [];

 // Lấy danh sách video sản phẩm
 const videos = product?.videos ?? [];

 // Lấy danh sách reviews
 const reviews = product?.reviews ?? [];
 const [selectedMedia, setSelectedMedia] = useState<{
  type: "image" | "video";
  index: number;
 }>({
  type: "image",
  index: 0,
 });
 const [quantity, setQuantity] = useState(1);
 const [activeTab, setActiveTab] = useState("description");

 const [customerName, setCustomerName] = useState("");
 const [phone, setPhone] = useState("");
 const [address, setAddress] = useState("");
 const [note, setNote] = useState("");
 const [province, setProvince] = useState("");

 const [isSubmitting, setIsSubmitting] = useState(false);
 const [submitMessage, setSubmitMessage] = useState("");

 const [showSuccessPopup, setShowSuccessPopup] = useState(false);
 const [successOrderNumber, setSuccessOrderNumber] = useState("");
 const [showOrderPopup, setShowOrderPopup] = useState(false);
 const [isFavorite, setIsFavorite] = useState(false);
 const [searchQuery, setSearchQuery] = useState("");
 const [showMobileMenu, setShowMobileMenu] = useState(false);
 const [totalPrice, setTotalPrice] = useState(89000);
 useEffect(() => {
  document.body.style.overflow = showOrderPopup || showSuccessPopup ? "hidden" : "";

  return () => {
   document.body.style.overflow = "";
  };
 }, [showOrderPopup, showSuccessPopup]);
 const thumbnailRef = useRef<HTMLDivElement>(null);

 const availableTabs = [
  { id: "description", label: "Mô tả sản phẩm" },
  ...(product?.usageSteps?.length ? [{ id: "usage", label: "Hướng dẫn sử dụng" }] : []),
  ...(product?.specifications?.length ? [{ id: "specifications", label: "Thông tin chi tiết" }] : []),
  ...(product?.reviews?.length ? [{ id: "reviews", label: "Đánh giá sản phẩm" }] : []),
 ];

 const formatPrice = (price: number) => {
  return new Intl.NumberFormat("vi-VN").format(price) + "₫";
 };

 const discount = useMemo(() => {
  if (!product || !product.originalPrice || product.originalPrice <= product.price) {
   return 0;
  }

  return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
 }, [product?.originalPrice, product?.price]);

 const scrollToOrder = () => {
  setSubmitMessage("");
  setShowOrderPopup(true);
 };

 const handleQuantity = (type: "increase" | "decrease") => {
  setQuantity((prev) => {
   if (type === "increase") {
    return Math.min(prev + 1, 99);
   }

   return Math.max(prev - 1, 1);
  });
 };

 const scrollThumbnails = (direction: "left" | "right") => {
  thumbnailRef.current?.scrollBy({
   left: direction === "right" ? 150 : -150,
   behavior: "smooth",
  });
 };

 const scrollToSection = (id: string) => {
  setActiveTab(id);

  document.getElementById(id)?.scrollIntoView({
   behavior: "smooth",
   block: "start",
  });
 };

 const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();

  document.getElementById("product-detail")?.scrollIntoView({
   behavior: "smooth",
  });
 };

 const handleSubmitOrder = async (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();

  if (!customerName.trim() || !phone.trim() || !province || !address.trim()) {
   setSubmitMessage("Vui lòng nhập đầy đủ thông tin nhận hàng.");
   return;
  }

  if (!/^(0|\+84)[0-9]{9,10}$/.test(phone.trim())) {
   setSubmitMessage("Số điện thoại không hợp lệ.");
   return;
  }

  if (!product?.productId || !product.storeId) {
   setSubmitMessage("Thông tin sản phẩm hoặc cửa hàng chưa được cấu hình.");
   return;
  }

  const payload = {
   storeId: product.storeId,

   customer: {
    name: customerName.trim(),
    phone: phone.trim(),
    email: "",
   },

   shippingAddress: {
    province,
    district: "",
    ward: "",
    address: address.trim(),
    postalCode: "",
   },

   items: [
    {
     productId: product.productId,
     quantity,
    },
   ],

   shippingFee: 0,
   discount: 0,
   currency: "VND",
   paymentMethod: "COD",
   note: note.trim(),
   shippingMethod: "",
  };

  try {
   setIsSubmitting(true);
   setSubmitMessage("");

   const response = await axios.post("/api/orders", payload);

   if (!response.data?.success) {
    throw new Error(response.data?.message || "Không thể tạo đơn hàng.");
   }

   const orderNumber = response.data.order?.orderNumber || "";

   setSuccessOrderNumber(orderNumber);
   setShowOrderPopup(false);
   setShowSuccessPopup(true);

   setCustomerName("");
   setPhone("");
   setAddress("");
   setNote("");
   setProvince("");
   setQuantity(1);
  } catch (error: any) {
   console.error("Submit order error:", error);

   const message = error.response?.data?.message || error.message || "Không thể gửi đơn hàng. Vui lòng thử lại.";

   setSubmitMessage(message);
  } finally {
   setIsSubmitting(false);
  }
 };

 if (!router.isReady) {
  return (
   <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5]">
    <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#ffd5ca] border-t-[#EE4D2D]" />
   </div>
  );
 }

 if (!product || !currentSlug) {
  return (
   <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
    <FiPackage size={48} className="text-gray-300" />

    <h1 className="text-xl font-medium">Không tìm thấy sản phẩm</h1>

    <a href="/" className="text-sm text-[#EE4D2D] hover:underline">
     Quay lại trang chủ
    </a>
   </div>
  );
 }
 if (!router.isReady) {
  return (
   <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5]">
    <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#ffd5ca] border-t-[#EE4D2D]" />
   </div>
  );
 }

 if (!product) {
  return (
   <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
    <FiPackage size={48} className="text-gray-300" />

    <h1 className="text-xl font-medium">Không tìm thấy sản phẩm</h1>

    <a href="/" className="text-sm text-[#EE4D2D] hover:underline">
     Quay lại trang chủ
    </a>
   </div>
  );
 }
 return (
  <>
   <main className="mx-auto max-w-[1200px] px-3 md:px-4">
    {/* PRODUCT DETAIL */}
    <section id="product-detail" className="bg-white p-0 shadow-sm sm:p-5 lg:p-7">
     <div className="grid grid-cols-1 gap-6 lg:grid-cols-[450px_minmax(0,1fr)] lg:gap-8">
      {/* PRODUCT GALLERY */}

      <div className="min-w-0">
       {/* MAIN MEDIA */}

       <div className="relative aspect-square overflow-hidden bg-white">
        {selectedMedia.type === "image" ? (
         images.length > 0 ? (
          <img src={images[selectedMedia.index] || images[0]} alt={product.name} className="h-full w-full object-contain" fetchPriority="high" />
         ) : (
          <div className="flex h-full items-center justify-center text-gray-300">
           <FiPackage size={60} />
          </div>
         )
        ) : (
         <video key={videos[selectedMedia.index]} src={videos[selectedMedia.index]} controls autoPlay playsInline className="h-full w-full object-contain" />
        )}

        {product.badges?.[0] && <span className="absolute left-0 top-0 bg-[#EE4D2D] px-3 py-1 text-xs text-white">{product.badges[0]}</span>}

        {discount > 0 && (
         <div className="absolute right-0 top-0 flex flex-col items-center bg-[#FFD839] px-2 py-1 text-[#EE4D2D]">
          <span className="text-xs font-bold">-{discount}%</span>
          <span className="text-[9px] font-medium">GIẢM</span>
         </div>
        )}
       </div>

       {/* THUMBNAILS */}

       <div className="relative mt-3">
        <div ref={thumbnailRef} className="flex gap-2 overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden">
         {/* IMAGE THUMBNAILS */}

         {images.map((image: string, index: number) => (
          <button
           key={`image-${index}`}
           type="button"
           onClick={() =>
            setSelectedMedia({
             type: "image",
             index,
            })
           }
           className={`relative aspect-square w-[72px] shrink-0 overflow-hidden border-2 transition sm:w-[82px] ${
            selectedMedia.type === "image" && selectedMedia.index === index ? "border-[#EE4D2D]" : "border-transparent hover:border-[#EE4D2D]"
           }`}>
           <img src={image} alt={`${product.name} - ảnh ${index + 1}`} className="h-full w-full object-cover" loading="lazy" />
          </button>
         ))}

         {/* VIDEO THUMBNAILS */}

         {videos.map((video, index) => (
          <button
           key={`video-${index}`}
           type="button"
           onClick={() =>
            setSelectedMedia({
             type: "video",
             index,
            })
           }
           className={`relative aspect-square w-[72px] shrink-0 overflow-hidden border-2 bg-gray-900 transition sm:w-[82px] ${
            selectedMedia.type === "video" && selectedMedia.index === index ? "border-[#EE4D2D]" : "border-transparent hover:border-[#EE4D2D]"
           }`}>
           <video src={video} muted preload="metadata" className="h-full w-full object-cover" />

           {/* PLAY ICON */}

           <div className="absolute inset-0 flex items-center justify-center bg-black/25">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white">
             <FiPlay size={15} fill="white" />
            </div>
           </div>

           <span className="absolute bottom-1 left-1 rounded-sm bg-black/60 px-1.5 py-0.5 text-[9px] text-white">VIDEO</span>
          </button>
         ))}
        </div>

        {/* THUMBNAIL NAVIGATION */}

        {images.length + videos.length > 5 && (
         <>
          <button
           type="button"
           onClick={() => scrollThumbnails("left")}
           className="absolute -left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md"
           aria-label="Ảnh trước">
           ‹
          </button>

          <button
           type="button"
           onClick={() => scrollThumbnails("right")}
           className="absolute -right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md"
           aria-label="Ảnh tiếp theo">
           ›
          </button>
         </>
        )}
       </div>
      </div>

      {/* PRODUCT INFORMATION */}

      <div className="min-w-0">
       {/* TITLE */}

       <div className="flex flex-wrap items-start gap-2">
        {product.badges?.[0] && (
         <span className="mt-1 shrink-0 rounded-sm bg-[#EE4D2D] px-1.5 py-0.5 text-[11px] font-medium text-white">{product.badges[0]}</span>
        )}

        <h1 className="text-lg font-medium leading-7 text-[#222] sm:text-xl">{product.name}</h1>
       </div>

       {/* RATING */}

       <div className="mt-4 flex items-center gap-2 text-sm">
        <div className="flex items-center gap-[2px]">
         <FaStar color="#FBC21E" />
         4.9/5 <span className="text-xs text-[#0FC3C1]">(40.3k)</span>
        </div>
        <span>|</span>
        <div className="flex items-center gap-[2px] text-xs">
         Đã bán <span className="font-bold">82.7k</span>
        </div>
        <div className="flex items-center gap-[2px] text-xs">
         <FiTruck /> Miễn phí vận chuyển
        </div>
       </div>

       {/* PRICE */}

       <div className="mt-6 flex flex-wrap items-center gap-3 bg-[#FFF5F1] px-4 py-5 sm:px-5">
        {product.originalPrice && product.originalPrice > product.price && (
         <span className="text-sm text-gray-400 line-through">{formatPrice(product.originalPrice)}</span>
        )}

        <span className="text-3xl font-medium text-[#EE4D2D]">{formatPrice(product.price)}</span>

        {discount > 0 && <span className="rounded-sm bg-[#EE4D2D] px-2 py-1 text-xs font-semibold text-white">GIẢM {discount}%</span>}
       </div>

       {/* SHIPPING */}

       <div className="mt-6 space-y-5 text-sm">
        <div className="grid grid-cols-[105px_1fr] gap-3">
         <span className="text-gray-500">Vận chuyển</span>

         <div className="space-y-2">
          <div className="flex items-start gap-2">
           <FiTruck size={19} className="shrink-0 text-[#EE4D2D]" />

           <div>
            <p>{product.shippingText || "Hỗ trợ giao hàng toàn quốc"}</p>

            <p className="mt-1 text-xs text-gray-400">Thời gian giao hàng tùy theo khu vực</p>
           </div>
          </div>

          <div className="flex items-center gap-2 text-gray-500">
           <FiMapPin className="text-[#EE4D2D]" />
           <span>Giao hàng trên toàn quốc</span>
          </div>
         </div>
        </div>

        <div className="grid grid-cols-[105px_1fr] gap-3">
         <span className="text-gray-500">Chính sách</span>

         <div className="flex items-center gap-2">
          <FiShield className="text-[#EE4D2D]" />
          <span>{product.warrantyText || "Hỗ trợ khách hàng khi cần thiết"}</span>
         </div>
        </div>
       </div>

       {/* PURCHASE BUTTONS */}

       <div className="mt-8 flex flex-wrap gap-3">
        <button
         type="button"
         onClick={scrollToOrder}
         className="flex h-12 flex-1 items-center justify-center gap-2 border border-[#EE4D2D] bg-[#FFF5F1] px-4 text-sm text-[#EE4D2D] transition hover:bg-[#ffebe5] sm:flex-none sm:px-6">
         <FiShoppingCart size={19} />
         <span>Thêm vào giỏ hàng</span>
        </button>

        <button
         type="button"
         onClick={scrollToOrder}
         className="h-12 flex-1 bg-[#EE4D2D] px-6 text-sm font-medium text-white transition hover:bg-[#d83e20] sm:flex-none sm:px-10">
         Mua ngay
        </button>
       </div>

       <div className="mt-5 flex items-center gap-2 text-xs text-gray-500">
        <FiShield className="text-[#EE4D2D]" />
        Cam kết hỗ trợ khách hàng trong quá trình mua hàng.
       </div>
      </div>
     </div>
    </section>

    {/* ================= CUSTOMER REVIEWS ================= */}
    <section className="mt-12 w-full bg-white">
     {/* Review heading */}
     <div className="flex items-center justify-between gap-2">
      <h2 className="text-[17px] md:text-[19px] font-bold text-[#222]">Đánh giá của khách hàng (46.3k)</h2>

      <button type="button" className="whitespace-nowrap text-[14px] md:text-[16px] text-[#333] hover:text-[#EE4D2D]">
       Xem thêm &gt;
      </button>
     </div>

     {/* Overall rating */}
     <div className="mt-2 flex items-center gap-2">
      <span className="text-[18px] font-bold text-[#222]">4.9</span>

      <span className="text-[16px] text-[#555]">/5</span>

      <StarRating rating={4.5} />
     </div>

     {/* Customer review */}
     {reviews.map((customer, index) => (
      <div className="mt-5">
       {/* Avatar and customer name */}
       <div className="flex items-center gap-3">
        <img src={customer.avatar} alt="Khách hàng NgocHa34" className="h-[55px] w-[55px] rounded-full object-cover" />

        <div>
         <p className="text-[16px] font-medium text-[#222]">{customer.name}</p>

         <div className="mt-1">
          <StarRating rating={5} />
         </div>
        </div>
       </div>

       {/* Review content */}
       <p className="mt-3 text-[16px] md:text-[18px] leading-[1.55] text-[#222]">
        Mình bị mất ngủ nên dạo rụng tóc ngày càng nhiều, dùng thử nhiều loại dầu gội nhưng không hiệu quả. Được bạn giới thiệu xà phòng gội này, mình kiên trì
        dùng 2 tuần thì thấy tóc giảm rụng rõ rệt, da đầu không còn ngứa, tóc con bắt đầu mọc lại. Rất mừng vì tìm được sản phẩm thiên nhiên lành tính, không
        hoá chất.
       </p>

       {/* Review images - horizontal scroll */}
       <div className="mt-3 -mx-1">
        <div className="flex gap-3 overflow-x-auto px-1 pb-3 snap-x snap-mandatory">
         {customer.image?.map((image, index) => (
          <div key={index} className="h-[250px] w-[210px] min-w-[210px] md:h-[300px] md:w-[230px] md:min-w-[230px] overflow-hidden snap-start">
           <img src={image} alt={`Ảnh đánh giá sản phẩm ${index + 1}`} className="h-full w-full object-cover" />
          </div>
         ))}
        </div>
       </div>
      </div>
     ))}
    </section>
    <section className="mt-8 grid grid-cols-1 md:grid-cols-3">
     <img className="w-full" src="/reviews/jpeg (3).webp" alt="" />
     <img className="w-full" src="/reviews/png (1).webp" alt="" />

     <img className="w-full" src="/reviews/png.webp" alt="" />
    </section>
    <section className="w-full bg-[#f1f0e9] py-5 px-2">
     <div className="mx-auto max-w-[600px]">
      {/* Heading */}
      <h2 className="mb-5 text-center text-[23px] font-extrabold uppercase leading-[1.45] text-red-600 sm:text-[28px]">
       HÃY SỬ DỤNG NGAY
       <br />
       XÀ PHÒNG GỘI ĐẦU MỌC TÓC
      </h2>

      {/* Image Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
       <div className="relative aspect-[3/4.7] overflow-hidden rounded-[20px] bg-gray-200">
        {/* Image */}
        <img src="/reviews/webp-ANIM.webp" alt="Kích thích mọc tóc" sizes="(max-width: 600px) 50vw, 300px" className="object-cover" />

        {/* Label */}
        <div className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#a5a000] px-4 py-2 text-center text-[13px] font-semibold text-white shadow-md sm:text-sm">
         Kích thích mọc tóc
        </div>
       </div>
       <div className="relative aspect-[3/4.7] overflow-hidden rounded-[20px] bg-gray-200">
        {/* Image */}
        <img src="/reviews/webp-ANIM (1).webp" alt="Kích thích mọc tóc" sizes="(max-width: 600px) 50vw, 300px" className="object-cover" />

        {/* Label */}
        <div className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#a5a000] px-4 py-2 text-center text-[13px] font-semibold text-white shadow-md sm:text-sm">
         Dùng thay dầu gội đầu
        </div>
       </div>
       <div className="relative aspect-[3/4.7] overflow-hidden rounded-[20px] bg-gray-200">
        {/* Image */}
        <img src="/reviews/webp-ANIM (2).webp" alt="Kích thích mọc tóc" sizes="(max-width: 600px) 50vw, 300px" className="object-cover" />

        {/* Label */}
        <div className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#a5a000] px-4 py-2 text-center text-[13px] font-semibold text-white shadow-md sm:text-sm">
         Tóc mọc đều dày
        </div>
       </div>
       <div className="relative aspect-[3/4.7] overflow-hidden rounded-[20px] bg-gray-200">
        {/* Image */}
        <img src="/reviews/webp-ANIM (3).webp" alt="Kích thích mọc tóc" sizes="(max-width: 600px) 50vw, 300px" className="object-cover" />

        {/* Label */}
        <div className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#a5a000] px-4 py-2 text-center text-[13px] font-semibold text-white shadow-md sm:text-sm">
         Tóc chắc khỏe
        </div>
       </div>
      </div>
     </div>
    </section>
    <section className="mt-8 grid grid-cols-1 md:grid-cols-2">
     <img className="w-full" src="/reviews/png (5).webp" alt="" />
     <img className="w-full" src="/reviews/png (2).webp" alt="" />

     <img className="w-full" src="/reviews/png (4).webp" alt="" />
     <img className="w-full" src="/reviews/png (3).webp" alt="" />
    </section>

    <section className="w-full bg-white px-[6px] py-2">
     <div className="mx-auto flex grid grid-cols-1 md:grid-cols-4 gap-[18px]">
      {/* BENEFIT 1 */}
      <div className="rounded-[5px] border border-[#54b9a9] bg-white px-[15px] py-[13px]">
       <h3 className="mb-[9px] font-serif text-[16px] font-bold italic leading-[1.4] text-[#218c43] underline underline-offset-2">
        1. Ngăn rụng tóc, phục hồi nang tóc
       </h3>

       <p className="mb-[12px] font-serif text-[15px] italic leading-[1.55] text-[#222222]">
        Với chiết xuất đậm đặc từ các thảo dược thiên nhiên cung cấp dưỡng chất cho da đầu, phục hồi các nang tóc khỏe, chặn đứng tình trạng rụng tóc
       </p>

       <div className="grid grid-cols-2 gap-[10px]">
        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (4).webp" alt="Ngăn rụng tóc" fill sizes="50vw" className="object-cover" />
        </div>

        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (5).webp" alt="Phục hồi nang tóc" fill sizes="50vw" className="object-cover" />
        </div>
       </div>
      </div>

      {/* BENEFIT 3 */}
      <div className="rounded-[5px] border border-[#54b9a9] bg-white px-[15px] py-[13px]">
       <h3 className="mb-[9px] font-serif text-[16px] font-bold italic leading-[1.4] text-[#218c43] underline underline-offset-2">
        2. Hói di truyền lâu năm cũng mọc tua tủa
       </h3>

       <p className="mb-[12px] font-serif text-[15px] italic leading-[1.55] text-[#222222]">
        Dưỡng chất thẩm thấu, kích thích tuần hoàn máu, phục hồi nang tóc hư tổn, giúp tóc mọc nhanh, dày và khỏe
       </p>

       <div className="grid grid-cols-2 gap-[10px]">
        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (6).webp" alt="Tóc hói" fill sizes="50vw" className="object-cover" />
        </div>

        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (7).webp" alt="Tóc mọc trở lại" fill sizes="50vw" className="object-cover" />
        </div>
       </div>
      </div>

      {/* BENEFIT 2 */}
      <div className="rounded-[5px] border border-[#54b9a9] bg-white px-[15px] py-[13px]">
       <h3 className="mb-[9px] font-serif text-[16px] font-bold italic leading-[1.4] text-[#218c43] underline underline-offset-2">
        3. HÓI CHỮ M không còn là nỗi lo
       </h3>

       <p className="mb-[12px] font-serif text-[15px] italic leading-[1.55] text-[#222222]">
        Hà Thủ Ô Đỏ giúp kích chân tóc sản sinh protein nuôi dưỡng và phát triển mô sừng tạo nên sợi tóc non, lấp đầy hói chữ M
       </p>

       <div className="grid grid-cols-2 gap-[10px]">
        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (8).webp" alt="Tóc hói" fill sizes="50vw" className="object-cover" />
        </div>

        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (9).webp" alt="Tóc mọc trở lại" fill sizes="50vw" className="object-cover" />
        </div>
       </div>
      </div>

      {/* BENEFIT 4 */}
      <div className="rounded-[5px] border border-[#54b9a9] bg-white px-[15px] py-[13px]">
       <h3 className="mb-[9px] font-serif text-[16px] font-bold italic leading-[1.4] text-[#218c43] underline underline-offset-2">
        4. Nuôi dưỡng tóc chắc khỏe, ngăn gãy rụng
       </h3>

       <p className="mb-[12px] font-serif text-[15px] italic leading-[1.55] text-[#222222]">
        Chiết xuất cỏ Usman, Nhân sâm và Dầu Jojoba giúp nuôi dưỡng sợi tóc chắc khỏe, cứng cáp, không bị rụng khi ngưng sử dụng sản phẩm.
       </p>

       <div className="grid grid-cols-2 gap-[10px]">
        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (10).webp" alt="Tóc hói" fill sizes="50vw" className="object-cover" />
        </div>

        <div className="relative aspect-square overflow-hidden rounded-[17px]">
         <Image src="/reviews/webp-ANIM (11).webp" alt="Tóc mọc trở lại" fill sizes="50vw" className="object-cover" />
        </div>
       </div>
      </div>
     </div>
    </section>

    <section className="w-full bg-[#f8faf6] px-3 py-6">
     <div className="mx-auto max-w-[420px] border border-[#dce8d8] bg-white p-3 sm:p-5">
      <h2 className="mb-5 text-center text-[17px] font-extrabold uppercase leading-snug tracking-tight text-[#35452b] sm:text-[19px]">
       Hiệu quả sử dụng nhìn thấy rõ rệt
      </h2>

      <div className="grid grid-cols-2 gap-2.5">
       {/* Before 1 */}
       <div className="relative aspect-[1.15/1] overflow-hidden bg-[#f0f0ed]">
        <Image src="/images/before-1.jpg" alt="Trước khi sử dụng" fill sizes="50vw" className="object-cover" />
        <span className="absolute bottom-0 left-0 bg-[#ef4444] px-2 py-1 text-xs font-bold text-white">TRƯỚC</span>
       </div>

       {/* After 1 */}
       <div className="relative aspect-[1.15/1] overflow-hidden bg-[#f0f0ed]">
        <Image src="/images/after-1.jpg" alt="Sau khi sử dụng" fill sizes="50vw" className="object-cover" />
        <span className="absolute bottom-0 left-0 bg-[#10b981] px-2 py-1 text-xs font-bold text-white">SAU</span>
       </div>

       {/* Before 2 */}
       <div className="relative aspect-[1.15/1] overflow-hidden bg-[#f0f0ed]">
        <Image src="/images/before-2.jpg" alt="Trước khi sử dụng" fill sizes="50vw" className="object-cover" />
        <span className="absolute bottom-0 left-0 bg-[#ef4444] px-2 py-1 text-xs font-bold text-white">TRƯỚC</span>
       </div>

       {/* After 2 */}
       <div className="relative aspect-[1.15/1] overflow-hidden bg-[#f0f0ed]">
        <Image src="/images/after-2.jpg" alt="Sau khi sử dụng" fill sizes="50vw" className="object-cover" />
        <span className="absolute bottom-0 left-0 bg-[#10b981] px-2 py-1 text-xs font-bold text-white">SAU</span>
       </div>
      </div>
     </div>
    </section>

    <section className="w-full bg-[#f5f4f3] px-3 py-6">
     <div className="mx-auto max-w-[420px]">
      {/* Title */}
      <h2 className="mb-6 text-center text-[22px] font-extrabold italic uppercase leading-tight text-[#d71920] sm:text-[25px]">
       Hiệu quả vượt trội của
       <br />
       xà phòng mọc tóc
      </h2>

      {/* Result 1 */}
      <div className="grid grid-cols-2 gap-3">
       <div className="relative aspect-square overflow-hidden shadow-sm">
        <Image src="/images/hair-before-1.jpg" alt="Tóc trước khi sử dụng" fill sizes="50vw" className="object-cover" />
       </div>

       <div className="relative aspect-square overflow-hidden shadow-sm">
        <Image src="/images/hair-after-1.jpg" alt="Tóc sau khi sử dụng" fill sizes="50vw" className="object-cover" />
       </div>
      </div>

      <div className="my-3 flex justify-center">
       <p className="border-2 border-dashed border-[#a18d7b] px-4 py-1.5 text-center text-[14px] text-[#51483f]">Sau 1 tuần tóc ngưng gãy rụng</p>
      </div>

      {/* Result 2 */}
      <div className="grid grid-cols-2 gap-3">
       <div className="relative aspect-square overflow-hidden shadow-sm">
        <Image src="/images/hair-before-2.jpg" alt="Tóc trước khi sử dụng" fill sizes="50vw" className="object-cover" />
       </div>

       <div className="relative aspect-square overflow-hidden shadow-sm">
        <Image src="/images/hair-after-2.jpg" alt="Tóc sau khi sử dụng" fill sizes="50vw" className="object-cover" />
       </div>
      </div>

      <div className="my-3 flex justify-center">
       <p className="border-2 border-dashed border-[#a18d7b] px-4 py-1.5 text-center text-[14px] text-[#51483f]">Sau 2 tuần tóc con mọc trở lại</p>
      </div>

      {/* Result 3 */}
      <div className="grid grid-cols-2 gap-3">
       <div className="relative aspect-square overflow-hidden shadow-sm">
        <Image src="/images/hair-before-3.jpg" alt="Tóc trước khi sử dụng" fill sizes="50vw" className="object-cover" />
       </div>

       <div className="relative aspect-square overflow-hidden shadow-sm">
        <Image src="/images/hair-after-3.jpg" alt="Tóc sau khi sử dụng" fill sizes="50vw" className="object-cover" />
       </div>
      </div>

      <div className="mt-3 flex justify-center">
       <p className="border-2 border-dashed border-[#a18d7b] px-4 py-1.5 text-center text-[14px] text-[#51483f]">Sau 1 liệu trình, hói đã biến mất</p>
      </div>
     </div>
    </section>

    <section>
     <img className="w-full" src="/reviews/pn556g.webp" alt=""></img>
    </section>
    {/* ORDER FORM POPUP */}

    {showOrderPopup && (
     <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/60 px-3 py-4 sm:px-5"
      onClick={(event) => {
       if (event.target === event.currentTarget && !isSubmitting) {
        setShowOrderPopup(false);
       }
      }}>
      <div className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
       {/* POPUP HEADER */}

       <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7">
        <div>
         <h2 className="text-lg font-semibold text-[#333]">ĐẶT HÀNG</h2>
         <p className="mt-1 text-xs text-gray-500">Vui lòng điền thông tin nhận hàng</p>
        </div>

        <button
         type="button"
         onClick={() => setShowOrderPopup(false)}
         disabled={isSubmitting}
         className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
         aria-label="Đóng popup">
         <FiX size={22} />
        </button>
       </div>

       {/* POPUP CONTENT */}

       <div className="overflow-y-auto px-5 py-5 sm:px-7">
        {/* SELECTED PRODUCT */}

        <div className="flex gap-4 border-b border-gray-100 pb-5">
         <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-gray-50">
          {images[0] && <img src={images[0]} alt={product.name} className="h-full w-full object-cover" />}
         </div>

         <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-medium text-gray-800">{product.name}</h3>

          <p className="mt-2 text-lg font-semibold text-[#EE4D2D]">{formatPrice(product.price)}</p>

          <p className="mt-1 text-xs text-gray-400">Số lượng: {quantity}</p>
         </div>
        </div>

        {/* ORDER FORM */}

        <form onSubmit={handleSubmitOrder} className="mt-5 space-y-4">
         {/* NAME */}

         <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
           Họ và tên <span className="text-red-500">*</span>
          </label>

          <input
           type="text"
           required
           autoComplete="name"
           value={customerName}
           onChange={(event) => setCustomerName(event.target.value)}
           placeholder="Nhập họ và tên của bạn"
           className="h-11 w-full rounded-md border border-gray-200 px-4 text-sm outline-none transition focus:border-[#EE4D2D]"
          />
         </div>

         {/* PHONE */}

         <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
           Số điện thoại <span className="text-red-500">*</span>
          </label>

          <input
           type="tel"
           required
           autoComplete="tel"
           value={phone}
           onChange={(event) => setPhone(event.target.value)}
           placeholder="Nhập số điện thoại nhận hàng"
           className="h-11 w-full rounded-md border border-gray-200 px-4 text-sm outline-none transition focus:border-[#EE4D2D]"
          />
         </div>

         {/* PROVINCE */}

         <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
           Tỉnh/Thành phố <span className="text-red-500">*</span>
          </label>

          <div className="relative">
           <select
            required
            name="province"
            value={province}
            onChange={(event) => setProvince(event.target.value)}
            className="h-11 w-full appearance-none rounded-md border border-gray-200 bg-white px-4 pr-10 text-sm outline-none transition focus:border-[#EE4D2D]">
            <option value="" disabled>
             Chọn tỉnh/thành phố
            </option>

            {provinces.map(([id, name]) => (
             <option key={id} value={`${id}:${name}`}>
              {name}
             </option>
            ))}
           </select>

           <FiChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
         </div>

         {/* ADDRESS */}

         <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
           Địa chỉ nhận hàng <span className="text-red-500">*</span>
          </label>

          <textarea
           required
           autoComplete="street-address"
           value={address}
           onChange={(event) => setAddress(event.target.value)}
           placeholder="Số nhà, tên đường, phường/xã..."
           rows={2}
           className="w-full resize-none rounded-md border border-gray-200 p-3 text-sm outline-none transition focus:border-[#EE4D2D]"
          />
         </div>

         {/* NOTE */}

         <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
           Ghi chú
           <span className="ml-1 font-normal text-gray-400">(Không bắt buộc)</span>
          </label>

          <textarea
           value={note}
           onChange={(event) => setNote(event.target.value)}
           placeholder="Ghi chú thêm cho người bán..."
           rows={2}
           className="w-full resize-none rounded-md border border-gray-200 p-3 text-sm outline-none transition focus:border-[#EE4D2D]"
          />
         </div>

         {/* ORDER SUMMARY */}

         <div className="rounded-md bg-[#FFF5F1] p-4">
          <div className="text-sm font-medium text-gray-700 mb-3">Chọn số lượng sản phẩm</div>

          <div className="space-y-2">
           {[
            { quantity: 1, price: 89000, label: "1 bánh phòng mọc tóc", priceText: 89000 },
            { quantity: 2, price: 149000, label: "2 bánh xà phòng mọc tóc", priceText: 149000 },
            { quantity: 3, price: 199000, label: "3 bánh xà phòng mọc tóc", priceText: 199000 },
           ].map((option) => (
            <button
             key={option.quantity}
             type="button"
             onClick={() => {
              setQuantity(option.quantity);
              setTotalPrice(option.price);
             }}
             className={`flex w-full items-center justify-between rounded-md border p-3 transition ${
              quantity === option.quantity ? "border-[#EE4D2D] bg-white ring-1 ring-[#EE4D2D]" : "border-gray-200 bg-white hover:border-[#EE4D2D]"
             }`}>
             <div className="flex items-center gap-3">
              <div
               className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                quantity === option.quantity ? "border-[#EE4D2D]" : "border-gray-300"
               }`}>
               {quantity === option.quantity && <div className="h-2 w-2 rounded-full bg-[#EE4D2D]" />}
              </div>

              <span className="text-sm text-gray-700">{option.label}</span>
             </div>

             <span className="font-bold text-[#EE4D2D]">{option.priceText}</span>
            </button>
           ))}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#f2d9d0] pt-4">
           <span className="text-sm font-semibold">Tổng thanh toán</span>

           <span className="text-xl font-bold text-[#EE4D2D]">{formatPrice(totalPrice)}</span>
          </div>

          <p className="mt-2 text-[11px] text-gray-500">Phí vận chuyển 0đ. Miễn phí vận chuyển toàn quốc</p>
         </div>

         {/* ERROR MESSAGE */}

         {submitMessage && (
          <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-600">
           {submitMessage}
          </div>
         )}

         {/* SUBMIT */}

         <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#EE4D2D] text-sm font-semibold text-white transition hover:bg-[#d83e20] disabled:cursor-not-allowed disabled:opacity-60">
          <FiShoppingCart size={18} />

          {isSubmitting ? "ĐANG GỬI ĐƠN HÀNG..." : "ĐẶT HÀNG NGAY"}
         </button>

         <div className="flex items-center justify-center gap-2 pb-1 text-xs text-gray-400">
          <FiShield className="text-[#EE4D2D]" />
          Thanh toán khi nhận hàng. Miễn phí đổi trả nếu không ưng ý trong vòng 7 ngày.
         </div>
        </form>
       </div>
      </div>
     </div>
    )}
   </main>

   {/* MOBILE STICKY PURCHASE BAR */}

   <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white p-3 shadow-lg md:hidden">
    <div className="flex items-center gap-3">
     <button
      type="button"
      onClick={scrollToOrder}
      className="flex h-11 w-12 shrink-0 items-center justify-center border border-[#EE4D2D] bg-[#FFF5F1] text-[#EE4D2D]">
      <FiShoppingCart size={20} />
     </button>

     <div className="min-w-0 flex-1">
      <p className="text-[10px] text-gray-400">Tổng tiền ({quantity} sản phẩm)</p>

      <p className="truncate text-base font-medium text-[#EE4D2D]">{formatPrice(totalPrice)}</p>
     </div>

     <button type="button" onClick={scrollToOrder} className="h-11 shrink-0 bg-[#EE4D2D] px-5 text-sm font-medium text-white">
      Mua ngay
     </button>
    </div>
   </div>

   {/* SUCCESS POPUP */}

   {showSuccessPopup && (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 px-4 py-6">
     <div className="relative w-full max-w-md rounded-sm bg-white px-6 py-8 text-center shadow-2xl sm:px-8">
      <button type="button" onClick={() => setShowSuccessPopup(false)} className="absolute right-4 top-4 text-gray-400 hover:text-gray-700" aria-label="Đóng">
       <FiX size={22} />
      </button>

      <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF1EC]">
       <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EE4D2D]">
        <FiCheck size={32} className="text-white" />
       </div>
      </div>

      <h2 className="text-xl font-bold text-[#333] sm:text-2xl">ĐẶT HÀNG THÀNH CÔNG!</h2>

      <p className="mt-3 text-sm leading-6 text-gray-500">
       Cảm ơn bạn đã tin tưởng và lựa chọn sản phẩm của chúng tôi. Đơn hàng của bạn đã được ghi nhận thành công.
      </p>

      {successOrderNumber && (
       <div className="mt-5 bg-[#FFF5F1] p-4">
        <p className="text-xs text-gray-500">MÃ ĐƠN HÀNG CỦA BẠN</p>

        <p className="mt-2 text-lg font-bold text-[#EE4D2D]">{successOrderNumber}</p>
       </div>
      )}

      <div className="mt-5 flex items-start gap-2 bg-green-50 p-3 text-left">
       <FiClock className="mt-0.5 shrink-0 text-green-600" />

       <p className="text-xs leading-5 text-green-700">Nhân viên của chúng tôi sẽ sớm liên hệ với bạn để xác nhận thông tin và giao hàng.</p>
      </div>

      <button
       type="button"
       onClick={() => setShowSuccessPopup(false)}
       className="mt-6 h-12 w-full rounded-sm bg-[#EE4D2D] text-sm font-medium text-white transition hover:bg-[#d83e20]">
       TIẾP TỤC MUA SẮM
      </button>
     </div>
    </div>
   )}
  </>
 );
}

ProductDetailPage.Layout = "Default";
