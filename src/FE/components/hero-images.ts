// Ảnh của các tấm ảnh bay ở phần đầu trang chủ (HeroGather).
// Tách riêng để trang chủ khai báo <link rel="preload"> cho đúng các ảnh này: trình duyệt tải ảnh ngay khi đọc HTML,
// không phải chờ JavaScript chạy xong mới tải.
import heroPets from "@/FE/assets/hero-pets.jpg";
import petCorgi from "@/FE/assets/pet-corgi.jpg";
import petCat from "@/FE/assets/pet-cat.jpg";
import petVet from "@/FE/assets/pet-vet.jpg";
import petRabbit from "@/FE/assets/pet-rabbit.jpg";
import petSpa from "@/FE/assets/pet-spa.jpg";
import slideGroom from "@/FE/assets/slide-groom.jpg";

export const HERO_IMG = { heroPets, petCorgi, petCat, petVet, petRabbit, petSpa, slideGroom };
export const HERO_IMAGE_URLS = Object.values(HERO_IMG);
