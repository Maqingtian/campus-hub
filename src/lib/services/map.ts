import { Prisma } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/services/notifications";

export type ListMapPlacesInput = {
  page: number;
  pageSize: number;
  categoryCode?: string;
};

export type ListMapReviewsInput = {
  placeId: string;
  page: number;
  pageSize: number;
};

// 查询地图分类字典。
export async function listMapCategories() {
  return prisma.mapCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      sortOrder: true,
    },
  });
}

// 创建地点，支持地图点位与食堂窗口两种定位方式。
export async function createMapPlace(
  creatorId: string,
  payload: {
    categoryCode: string;
    locationType: "MAP_POINT" | "CANTEEN_WINDOW";
    title: string;
    description?: string;
    address?: string;
    latitude?: number;
    longitude?: number;
    canteenName?: string;
    canteenFloor?: string;
    canteenWindow?: string;
  },
) {
  const category = await prisma.mapCategory.findFirst({
    where: {
      code: payload.categoryCode,
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  if (!category) {
    throw new AppError("地图分类不存在", "NOT_FOUND", 404);
  }

  if (
    payload.locationType === "MAP_POINT" &&
    (typeof payload.latitude !== "number" || typeof payload.longitude !== "number")
  ) {
    throw new AppError("地图点位必须包含经纬度", "VALIDATION_ERROR", 400);
  }

  if (
    payload.locationType === "CANTEEN_WINDOW" &&
    (!payload.canteenName || !payload.canteenFloor || !payload.canteenWindow)
  ) {
    throw new AppError("食堂窗口必须提供食堂名称、楼层、窗口号", "VALIDATION_ERROR", 400);
  }

  return prisma.mapPlace.create({
    data: {
      categoryId: category.id,
      locationType: payload.locationType,
      title: payload.title,
      description: payload.description,
      address: payload.address,
      latitude:
        payload.locationType === "MAP_POINT" && typeof payload.latitude === "number"
          ? new Prisma.Decimal(payload.latitude)
          : null,
      longitude:
        payload.locationType === "MAP_POINT" && typeof payload.longitude === "number"
          ? new Prisma.Decimal(payload.longitude)
          : null,
      canteenName:
        payload.locationType === "CANTEEN_WINDOW" ? payload.canteenName ?? null : null,
      canteenFloor:
        payload.locationType === "CANTEEN_WINDOW" ? payload.canteenFloor ?? null : null,
      canteenWindow:
        payload.locationType === "CANTEEN_WINDOW" ? payload.canteenWindow ?? null : null,
      creatorId,
    },
    select: {
      id: true,
      title: true,
      locationType: true,
      createdAt: true,
    },
  });
}

// 分页查询地图地点，并返回评分聚合信息。
export async function listMapPlaces(input: ListMapPlacesInput) {
  const { page, pageSize, categoryCode } = input;
  const skip = (page - 1) * pageSize;

  const where: Prisma.MapPlaceWhereInput = {};

  if (categoryCode) {
    where.category = {
      code: categoryCode,
    };
  }

  const [total, items] = await prisma.$transaction([
    prisma.mapPlace.count({ where }),
    prisma.mapPlace.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        locationType: true,
        title: true,
        description: true,
        address: true,
        latitude: true,
        longitude: true,
        canteenName: true,
        canteenFloor: true,
        canteenWindow: true,
        creatorId: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            code: true,
            name: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  const ids = items.map((item) => item.id);

  const reviewStats =
    ids.length === 0
      ? []
      : await prisma.mapReview.groupBy({
          by: ["placeId"],
          where: { placeId: { in: ids } },
          _count: { _all: true },
          _avg: { rating: true },
        });

  const statsMap = new Map(
    reviewStats.map((item) => [
      item.placeId,
      {
        reviewCount: item._count._all,
        avgRating: item._avg.rating,
      },
    ]),
  );

  return {
    total,
    page,
    pageSize,
    items: items.map((item) => {
      const stats = statsMap.get(item.id);

      return {
        ...item,
        latitude: item.latitude === null ? null : Number(item.latitude),
        longitude: item.longitude === null ? null : Number(item.longitude),
        locationLabel:
          item.locationType === "CANTEEN_WINDOW" && item.canteenName && item.canteenFloor && item.canteenWindow
            ? `${item.canteenName} ${item.canteenFloor} ${item.canteenWindow}`
            : item.address ?? null,
        reviewCount: stats?.reviewCount ?? 0,
        avgRating: stats?.avgRating ?? null,
      };
    }),
  };
}

// 查询地点详情并返回评分概览。
export async function getMapPlaceDetail(placeId: string) {
  const place = await prisma.mapPlace.findUnique({
    where: { id: placeId },
    select: {
      id: true,
      locationType: true,
      title: true,
      description: true,
      address: true,
      latitude: true,
      longitude: true,
      canteenName: true,
      canteenFloor: true,
      canteenWindow: true,
      creatorId: true,
      createdAt: true,
      updatedAt: true,
      category: {
        select: {
          code: true,
          name: true,
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!place) {
    throw new AppError("地点不存在", "NOT_FOUND", 404);
  }

  const stats = await prisma.mapReview.aggregate({
    where: { placeId },
    _avg: { rating: true },
    _count: { _all: true },
  });

  return {
    ...place,
    latitude: place.latitude === null ? null : Number(place.latitude),
    longitude: place.longitude === null ? null : Number(place.longitude),
    locationLabel:
      place.locationType === "CANTEEN_WINDOW" &&
      place.canteenName &&
      place.canteenFloor &&
      place.canteenWindow
        ? `${place.canteenName} ${place.canteenFloor} ${place.canteenWindow}`
        : place.address ?? null,
    reviewCount: stats._count._all,
    avgRating: stats._avg.rating,
  };
}

// 分页查询某地点评价。
export async function listMapReviews(input: ListMapReviewsInput) {
  const { placeId, page, pageSize } = input;
  const skip = (page - 1) * pageSize;

  const place = await prisma.mapPlace.findUnique({
    where: { id: placeId },
    select: { id: true },
  });

  if (!place) {
    throw new AppError("地点不存在", "NOT_FOUND", 404);
  }

  const [total, items] = await prisma.$transaction([
    prisma.mapReview.count({ where: { placeId } }),
    prisma.mapReview.findMany({
      where: { placeId },
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        placeId: true,
        userId: true,
        type: true,
        rating: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    }),
  ]);

  return {
    total,
    page,
    pageSize,
    items,
  };
}

// 添加或更新评价，确保同一用户对同一地点仅一条记录。
export async function upsertMapReview(
  placeId: string,
  userId: string,
  payload: {
    type: "RECOMMEND" | "WARN";
    rating: number;
    content: string;
  },
) {
  const place = await prisma.mapPlace.findUnique({
    where: { id: placeId },
    select: {
      id: true,
      title: true,
      creatorId: true,
    },
  });

  if (!place) {
    throw new AppError("地点不存在", "NOT_FOUND", 404);
  }

  const existingReview = await prisma.mapReview.findUnique({
    where: {
      placeId_userId: {
        placeId,
        userId,
      },
    },
    select: { id: true },
  });

  const review = await prisma.mapReview.upsert({
    where: {
      placeId_userId: {
        placeId,
        userId,
      },
    },
    update: {
      type: payload.type,
      rating: payload.rating,
      content: payload.content,
    },
    create: {
      placeId,
      userId,
      type: payload.type,
      rating: payload.rating,
      content: payload.content,
    },
    select: {
      id: true,
      placeId: true,
      userId: true,
      type: true,
      rating: true,
      content: true,
      updatedAt: true,
    },
  });

  // 非本人点评时，向地点创建者发送评论通知。
  if (place.creatorId !== userId) {
    await createNotification({
      userId: place.creatorId,
      actorId: userId,
      type: "MAP_REVIEW_RECEIVED",
      title: existingReview ? "你的地点有新评价更新" : "你的地点收到新评价",
      content: `《${place.title}》收到${payload.type === "RECOMMEND" ? "推荐" : "避雷"}评价`,
      link: "/map",
      payload: {
        placeId,
        reviewId: review.id,
        reviewType: payload.type,
      },
    });
  }

  return review;
}

export type GeocodeProvider = "mock" | "nominatim";

export type GeocodeResult = {
  provider: GeocodeProvider;
  query: string;
  latitude: number;
  longitude: number;
  displayName: string;
};

const geocodeCache = new Map<string, GeocodeResult>();
let lastNominatimRequestAt = 0;
const DEFAULT_SCHOOL_LAT = 31.140086;
const DEFAULT_SCHOOL_LNG = 118.627201;

function parseNumberEnv(key: string, fallback: number) {
  const value = Number(process.env[key]);
  return Number.isFinite(value) ? value : fallback;
}

// 计算稳定哈希，用于 mock 模式下生成可复现的坐标。
function hashAddress(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function resolveGeocodeProvider(provider?: GeocodeProvider): GeocodeProvider {
  if (provider) {
    return provider;
  }

  const value = (process.env.MAP_GEOCODE_PROVIDER ?? "mock").trim().toLowerCase();
  return value === "nominatim" ? "nominatim" : "mock";
}

// 解析 mock 坐标中心，优先级：MAP_MOCK_CENTER > NEXT_PUBLIC_SCHOOL > 代码默认值。
function resolveMockCenter() {
  const schoolLat = parseNumberEnv("NEXT_PUBLIC_SCHOOL_LAT", DEFAULT_SCHOOL_LAT);
  const schoolLng = parseNumberEnv("NEXT_PUBLIC_SCHOOL_LNG", DEFAULT_SCHOOL_LNG);

  return {
    latitude: parseNumberEnv("MAP_MOCK_CENTER_LAT", schoolLat),
    longitude: parseNumberEnv("MAP_MOCK_CENTER_LNG", schoolLng),
  };
}

// 在校园中心点附近生成模拟坐标，便于本地无第三方依赖时开发。
function geocodeByMock(address: string): GeocodeResult {
  const center = resolveMockCenter();
  const hash = hashAddress(address.trim().toLowerCase());

  const latOffset = ((hash % 2001) - 1000) / 100000;
  const lngOffset = ((Math.floor(hash / 2001) % 2001) - 1000) / 100000;

  return {
    provider: "mock",
    query: address,
    latitude: Number((center.latitude + latOffset).toFixed(6)),
    longitude: Number((center.longitude + lngOffset).toFixed(6)),
    displayName: `${address}（模拟坐标）`,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// 使用 Nominatim 免费地理编码服务解析地址坐标。
async function geocodeByNominatim(address: string): Promise<GeocodeResult> {
  const cacheKey = `nominatim:${address.trim().toLowerCase()}`;
  const cached = geocodeCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const now = Date.now();
  const elapsed = now - lastNominatimRequestAt;
  if (elapsed < 1000) {
    await sleep(1000 - elapsed);
  }
  lastNominatimRequestAt = Date.now();

  const endpoint = new URL("https://nominatim.openstreetmap.org/search");
  endpoint.searchParams.set("q", address);
  endpoint.searchParams.set("format", "jsonv2");
  endpoint.searchParams.set("limit", "1");
  endpoint.searchParams.set("addressdetails", "0");

  const userAgent =
    process.env.MAP_GEOCODE_USER_AGENT ??
    "campus-hub/1.0 (set MAP_GEOCODE_USER_AGENT in .env)";

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      "User-Agent": userAgent,
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new AppError(
      `地理编码服务暂不可用（HTTP ${response.status}）`,
      "UPSTREAM_ERROR",
      502,
    );
  }

  const payload = (await response.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;

  if (!Array.isArray(payload) || payload.length === 0) {
    throw new AppError("未找到匹配地点，请补充更完整地址", "NOT_FOUND", 404);
  }

  const first = payload[0];
  const latitude = Number(first.lat);
  const longitude = Number(first.lon);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new AppError("地理编码结果不合法", "UPSTREAM_ERROR", 502);
  }

  const result: GeocodeResult = {
    provider: "nominatim",
    query: address,
    latitude: Number(latitude.toFixed(6)),
    longitude: Number(longitude.toFixed(6)),
    displayName: first.display_name,
  };

  geocodeCache.set(cacheKey, result);
  return result;
}

// 地址地理编码：优先使用配置提供方，不可用时可降级到 mock。
export async function geocodeAddress(address: string, provider?: GeocodeProvider) {
  const selected = resolveGeocodeProvider(provider);

  if (selected === "mock") {
    return geocodeByMock(address);
  }

  try {
    return await geocodeByNominatim(address);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      throw error;
    }

    return geocodeByMock(address);
  }
}


