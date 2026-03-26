"use client";

import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Compass, Filter, MapPinned, Search, Soup, Star } from "lucide-react";
import { MapPlaceSummaryCard } from "@/components/ai/map-place-summary-card";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { SceneShowcase } from "@/components/common/scene-showcase";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { formatDate, requestApi } from "@/components/common/api";
import { MapCanvas } from "@/components/map/map-canvas";
import { campusMedia } from "@/constants/campus-media";

type MapCategory = {
  code: string;
  name: string;
};

type MapPlace = {
  id: string;
  locationType: "MAP_POINT" | "CANTEEN_WINDOW";
  title: string;
  description: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  canteenName: string | null;
  canteenFloor: string | null;
  canteenWindow: string | null;
  locationLabel: string | null;
  category: {
    code: string;
    name: string;
  };
  reviewCount: number;
  avgRating: number | null;
};

type MapPlaceListResponse = {
  items: MapPlace[];
};

type MapReview = {
  id: string;
  type: "RECOMMEND" | "WARN";
  rating: number;
  content: string;
  createdAt: string;
  user: {
    name: string | null;
    email: string | null;
  };
};

type MapReviewListResponse = {
  items: MapReview[];
};

type GeocodeResponse = {
  provider: "mock" | "nominatim";
  query: string;
  latitude: number;
  longitude: number;
  displayName: string;
};

type LocationFilter = "ALL" | "MAP_POINT" | "CANTEEN_WINDOW";

function formatReviewType(type: "RECOMMEND" | "WARN") {
  return type === "RECOMMEND" ? "推荐" : "避雷";
}

function formatLocationType(type: "MAP_POINT" | "CANTEEN_WINDOW") {
  return type === "MAP_POINT" ? "地图点位" : "食堂窗口";
}

function formatRating(value: number | null) {
  return value === null ? "暂无" : value;
}

export function MapMainPage() {
  const [categories, setCategories] = useState<MapCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState<LocationFilter>("ALL");
  const [keyword, setKeyword] = useState("");
  const [places, setPlaces] = useState<MapPlace[]>([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [placesLoaded, setPlacesLoaded] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState("");
  const [reviews, setReviews] = useState<MapReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [pickerEnabled, setPickerEnabled] = useState(false);

  const [newPlace, setNewPlace] = useState({
    categoryCode: "",
    locationType: "MAP_POINT" as "MAP_POINT" | "CANTEEN_WINDOW",
    title: "",
    description: "",
    address: "",
    latitude: "",
    longitude: "",
    canteenName: "",
    canteenFloor: "",
    canteenWindow: "",
  });

  const [reviewForm, setReviewForm] = useState({
    type: "RECOMMEND" as "RECOMMEND" | "WARN",
    rating: 5,
    content: "",
  });

  const { feedback, showInfo, showSuccess, showError, clearFeedback } = useFeedback();

  const pickedLatitude = Number(newPlace.latitude);
  const pickedLongitude = Number(newPlace.longitude);

  const pickedCoordinate =
    newPlace.locationType === "MAP_POINT" &&
    newPlace.latitude.trim().length > 0 &&
    newPlace.longitude.trim().length > 0 &&
    Number.isFinite(pickedLatitude) &&
    Number.isFinite(pickedLongitude)
      ? {
          latitude: pickedLatitude,
          longitude: pickedLongitude,
        }
      : null;

  const displayedPlaces = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    return places.filter((place) => {
      const matchLocation = locationFilter === "ALL" ? true : place.locationType === locationFilter;
      const matchKeyword =
        normalizedKeyword.length === 0
          ? true
          : place.title.toLowerCase().includes(normalizedKeyword) ||
            (place.description ?? "").toLowerCase().includes(normalizedKeyword) ||
            (place.locationLabel ?? "").toLowerCase().includes(normalizedKeyword) ||
            place.category.name.toLowerCase().includes(normalizedKeyword);

      return matchLocation && matchKeyword;
    });
  }, [keyword, locationFilter, places]);

  const mapPoints = useMemo(
    () =>
      displayedPlaces
        .filter((place) => place.latitude !== null && place.longitude !== null)
        .map((place) => ({
          id: place.id,
          title: place.title,
          categoryName: place.category.name,
          latitude: place.latitude as number,
          longitude: place.longitude as number,
        })),
    [displayedPlaces],
  );

  const textOnlyPlaces = useMemo(
    () => displayedPlaces.filter((place) => place.latitude === null || place.longitude === null),
    [displayedPlaces],
  );

  const selectedPlace = useMemo(
    () => displayedPlaces.find((place) => place.id === selectedPlaceId) ?? null,
    [displayedPlaces, selectedPlaceId],
  );

  const onPlaceCardKeyDown = (event: KeyboardEvent<HTMLElement>, placeId: string) => {
    // 保持地点卡片可通过键盘选择，替代原生 button 行为。
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedPlaceId(placeId);
    }
  };

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);

    try {
      const items = await requestApi<MapCategory[]>("/api/map/categories");
      setCategories(items);
      if (items.length > 0) {
        setNewPlace((current) => (current.categoryCode ? current : { ...current, categoryCode: items[0].code }));
      }
    } catch (error) {
      showError((error as Error).message);
      throw error;
    } finally {
      setCategoriesLoading(false);
    }
  }, [showError]);

  const loadPlaces = useCallback(
    async (category: string) => {
      const query = new URLSearchParams({ page: "1", pageSize: "50" });
      if (category) {
        query.set("category", category);
      }

      setPlacesLoading(true);
      try {
        const result = await requestApi<MapPlaceListResponse>(`/api/map/places?${query.toString()}`);
        setPlaces(result.items);
      } catch (error) {
        showError((error as Error).message);
        throw error;
      } finally {
        setPlacesLoading(false);
        setPlacesLoaded(true);
      }
    },
    [showError],
  );

  const loadReviews = useCallback(
    async (placeId: string) => {
      setReviewsLoading(true);
      try {
        const result = await requestApi<MapReviewListResponse>(`/api/map/places/${placeId}/reviews?page=1&pageSize=30`);
        setReviews(result.items);
      } catch (error) {
        showError((error as Error).message);
        throw error;
      } finally {
        setReviewsLoading(false);
      }
    },
    [showError],
  );

  useEffect(() => {
    loadCategories().catch(() => undefined);
  }, [loadCategories]);

  useEffect(() => {
    loadPlaces(categoryFilter).catch(() => undefined);
  }, [categoryFilter, loadPlaces]);

  useEffect(() => {
    if (!displayedPlaces.length) {
      setSelectedPlaceId("");
      setReviews([]);
      return;
    }

    const exists = displayedPlaces.some((place) => place.id === selectedPlaceId);
    if (!exists) {
      setSelectedPlaceId(displayedPlaces[0].id);
    }
  }, [displayedPlaces, selectedPlaceId]);

  useEffect(() => {
    if (selectedPlaceId) {
      loadReviews(selectedPlaceId).catch(() => undefined);
    }
  }, [loadReviews, selectedPlaceId]);

  // 统一触发地点刷新，避免多个入口重复拼接请求参数。
  const reloadPlaces = async (showRefreshNotice = false) => {
    clearFeedback();
    await loadPlaces(categoryFilter);
    if (showRefreshNotice) {
      showSuccess("地点列表已刷新");
    }
  };

  const onSubmitPlace = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    try {
      const created = await requestApi<{ id: string }>("/api/map/places", {
        method: "POST",
        body: JSON.stringify({
          categoryCode: newPlace.categoryCode,
          locationType: newPlace.locationType,
          title: newPlace.title,
          description: newPlace.description || undefined,
          address: newPlace.address || undefined,
          latitude:
            newPlace.locationType === "MAP_POINT" && newPlace.latitude.trim().length > 0
              ? Number(newPlace.latitude)
              : undefined,
          longitude:
            newPlace.locationType === "MAP_POINT" && newPlace.longitude.trim().length > 0
              ? Number(newPlace.longitude)
              : undefined,
          canteenName:
            newPlace.locationType === "CANTEEN_WINDOW" ? newPlace.canteenName || undefined : undefined,
          canteenFloor:
            newPlace.locationType === "CANTEEN_WINDOW" ? newPlace.canteenFloor || undefined : undefined,
          canteenWindow:
            newPlace.locationType === "CANTEEN_WINDOW" ? newPlace.canteenWindow || undefined : undefined,
        }),
      });

      setNewPlace((current) => ({
        ...current,
        title: "",
        description: "",
        address: "",
        latitude: "",
        longitude: "",
        canteenName: "",
        canteenFloor: "",
        canteenWindow: "",
      }));
      setPickerEnabled(false);
      showSuccess("地点已添加");
      await reloadPlaces();
      setSelectedPlaceId(created.id);
    } catch (error) {
      showError((error as Error).message);
    }
  };

  const onAutoFillCoordinates = async () => {
    const address = newPlace.address.trim();
    if (!address) {
      showError("请先填写地址，再自动获取坐标");
      return;
    }

    setGeocoding(true);
    clearFeedback();

    try {
      const result = await requestApi<GeocodeResponse>(`/api/map/geocode?address=${encodeURIComponent(address)}`);
      setNewPlace((current) => ({
        ...current,
        latitude: String(result.latitude),
        longitude: String(result.longitude),
      }));
      showInfo(`坐标来源：${result.provider}，解析结果：${result.displayName}`);
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setGeocoding(false);
    }
  };

  const onPickCoordinate = (coordinate: { latitude: number; longitude: number }) => {
    setNewPlace((current) => ({
      ...current,
      latitude: String(coordinate.latitude),
      longitude: String(coordinate.longitude),
    }));
    showInfo(`已在地图选点：${coordinate.latitude}, ${coordinate.longitude}`);
  };

  const onSubmitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedPlaceId) {
      showError("请先选择地点");
      return;
    }

    clearFeedback();
    try {
      await requestApi(`/api/map/places/${selectedPlaceId}/reviews`, {
        method: "POST",
        body: JSON.stringify(reviewForm),
      });
      setReviewForm({ type: "RECOMMEND", rating: 5, content: "" });
      showSuccess("评价已提交");
      await loadReviews(selectedPlaceId);
      await reloadPlaces();
    } catch (error) {
      showError((error as Error).message);
    }
  };

  const formatPlaceLocation = (place: MapPlace) => {
    if (place.locationType === "MAP_POINT") {
      return `地图坐标：${place.latitude ?? "-"}, ${place.longitude ?? "-"}`;
    }

    return `食堂定位：${place.locationLabel ?? "未填写位置"}`;
  };

  const stats = [
    {
      title: "当前地点数",
      value: displayedPlaces.length,
      description: "受分类、定位方式和关键词筛选影响。",
    },
    {
      title: "地图点位",
      value: mapPoints.length,
      description: "可直接在地图上高亮和聚焦。",
    },
    {
      title: "文本定位",
      value: textOnlyPlaces.length,
      description: "适用于食堂窗口等不依赖经纬度的位置。",
    },
  ];

  return (
    <main className="page-panel map-page-modern">
      <section className="hero-banner hero-banner-compact">
        <div className="hero-copy">
          <span className="hero-kicker">校园空间发现</span>
          <h1 className="page-title">校园地图</h1>
          <p className="page-subtitle">
            把教室、自习区、食堂窗口和实用点位收进一张真正好用的校园地图。
          </p>
        </div>
        <div className="hero-side-card">
          <div className="hero-side-head">
            <MapPinned size={18} strokeWidth={2.1} />
            <span>地图操作</span>
          </div>
          <div className="hero-action-grid">
            <button className="secondary" type="button" onClick={() => void reloadPlaces(true)} disabled={placesLoading}>
              {placesLoading ? "刷新中..." : "刷新地点"}
            </button>
            <button className="secondary" type="button" onClick={() => setPickerEnabled((value) => !value)}>
              {pickerEnabled ? "关闭地图点选" : "开启地图点选"}
            </button>
          </div>
        </div>
      </section>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <SceneShowcase
        eyebrow="空间总览"
        title="一张地图，串起校园里的吃、学、走与找"
        description="找地点、看评价、补信息都在同一处完成，地图不再只是坐标展示。"
        imageSrc={campusMedia.mapScene.imageSrc}
        imageAlt={campusMedia.mapScene.imageAlt}
        chips={["地图点位", "食堂窗口", "推荐 / 避雷", "地图选点"]}
        stats={stats.map((item) => ({
          label: item.title,
          value: item.value,
          note: item.description,
        }))}
      />

      <section className="list page-section">
        <div className="section-head">
          <div>
            <h2>筛选与概览</h2>
            <p className="meta">先筛选地点，再从列表选择目标地点查看评价和详情。</p>
          </div>
        </div>
        <div className="stat-grid">
          {stats.map((item) => (
            <article key={item.title} className="stat-card">
              <p className="meta">{item.title}</p>
              <strong>{item.value}</strong>
              <span>{item.description}</span>
            </article>
          ))}
        </div>
        <div className="filter-grid">
          <label className="filter-field">
            <span>分类</span>
            <select
              value={categoryFilter}
              onChange={(event) => {
                clearFeedback();
                setCategoryFilter(event.target.value);
              }}
            >
              <option value="">全部分类</option>
              {categories.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="filter-field">
            <span>定位方式</span>
            <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value as LocationFilter)}>
              <option value="ALL">全部方式</option>
              <option value="MAP_POINT">地图点位</option>
              <option value="CANTEEN_WINDOW">食堂窗口</option>
            </select>
          </label>
          <label className="filter-field">
            <span>关键词</span>
            <div className="filter-input-wrap">
              <Search size={16} strokeWidth={2.1} />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="按名称、分类或位置搜索"
              />
            </div>
          </label>
        </div>
        {(categoriesLoading || placesLoading) && !placesLoaded && (
          <StatePanel
            variant="loading"
            title="正在加载地图数据"
            description="正在读取分类、地点和默认选中项，请稍候。"
          />
        )}
      </section>

      <section className="map-layout">
        <article className="card map-layout-main">
          <div className="section-head section-head-compact">
            <div>
              <h2>交互地图</h2>
              <p className="meta">点击地图上的标记可直接切换到对应地点，新增地点时也可直接点图取坐标。</p>
            </div>
            <span className="viewer-role viewer-role-neutral">
              <Compass size={14} strokeWidth={2.1} />
              {pickerEnabled ? "点选模式已开启" : "浏览模式"}
            </span>
          </div>
          <MapCanvas
            points={mapPoints}
            pickerEnabled={newPlace.locationType === "MAP_POINT" && pickerEnabled}
            pickedCoordinate={pickedCoordinate}
            selectedPointId={selectedPlaceId}
            onSelectPoint={setSelectedPlaceId}
            onPickCoordinate={onPickCoordinate}
          />
        </article>

        <article className="card map-layout-side">
          <div className="section-head section-head-compact">
            <div>
              <h2>地点列表</h2>
              <p className="meta">左侧列表会和地图高亮联动，食堂窗口类地点在这里也能直接查看。</p>
            </div>
            <span className="viewer-role viewer-role-neutral">
              <Filter size={14} strokeWidth={2.1} />
              {displayedPlaces.length} 条结果
            </span>
          </div>

          {placesLoading && !placesLoaded ? null : displayedPlaces.length > 0 ? (
            <div className="map-side-list">
              {displayedPlaces.map((place) => (
                <article
                  key={place.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={place.id === selectedPlaceId}
                  className={place.id === selectedPlaceId ? "map-place-card map-place-card-active" : "map-place-card"}
                  onClick={() => setSelectedPlaceId(place.id)}
                  onKeyDown={(event) => onPlaceCardKeyDown(event, place.id)}
                >
                  <div className="map-place-head">
                    <strong>{place.title}</strong>
                    <span className="map-place-type">{formatLocationType(place.locationType)}</span>
                  </div>
                  <p>{place.description ?? "暂无说明"}</p>
                  <p className="meta">
                    {place.category.name} | {place.locationLabel ?? place.address ?? "未填写位置"}
                  </p>
                  <p className="meta">评分：{formatRating(place.avgRating)}（{place.reviewCount} 条）</p>
                </article>
              ))}
            </div>
          ) : (
            placesLoaded && (
              <StatePanel
                variant="empty"
                title="当前筛选下暂无地点"
                description="可以调整筛选条件，或在下方直接新增一条地图点位或食堂窗口定位。"
              />
            )
          )}
        </article>
      </section>

      <section className="dashboard-grid-two">
        <article className="card">
          <div className="section-head">
            <div>
              <h2>添加地点</h2>
              <p className="meta">支持地图点位与食堂窗口两种模式，食堂窗口不依赖经纬度。</p>
            </div>
            <span className="viewer-role viewer-role-neutral">
              <Soup size={14} strokeWidth={2.1} />
              {newPlace.locationType === "MAP_POINT" ? "地图点位" : "食堂窗口"}
            </span>
          </div>
          <form className="list" onSubmit={onSubmitPlace}>
            <label htmlFor="categoryCode">分类</label>
            <select
              id="categoryCode"
              value={newPlace.categoryCode}
              onChange={(event) => setNewPlace((current) => ({ ...current, categoryCode: event.target.value }))}
            >
              {categories.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>

            <label htmlFor="locationType">定位方式</label>
            <select
              id="locationType"
              value={newPlace.locationType}
              onChange={(event) => {
                const nextType = event.target.value as "MAP_POINT" | "CANTEEN_WINDOW";
                setNewPlace((current) => ({ ...current, locationType: nextType }));
                setPickerEnabled(false);
                clearFeedback();
              }}
            >
              <option value="MAP_POINT">地图点位</option>
              <option value="CANTEEN_WINDOW">食堂窗口</option>
            </select>

            <label htmlFor="title">名称</label>
            <input
              id="title"
              value={newPlace.title}
              onChange={(event) => setNewPlace((current) => ({ ...current, title: event.target.value }))}
              placeholder="例如：图书馆三楼静音区 / 一食堂二楼 8 号窗口"
            />

            <label htmlFor="description">说明</label>
            <textarea
              id="description"
              value={newPlace.description}
              onChange={(event) => setNewPlace((current) => ({ ...current, description: event.target.value }))}
              placeholder="补充推荐理由、避雷原因或使用建议"
            />

            {newPlace.locationType === "MAP_POINT" ? (
              <>
                <label htmlFor="address">地址</label>
                <input
                  id="address"
                  value={newPlace.address}
                  onChange={(event) => setNewPlace((current) => ({ ...current, address: event.target.value }))}
                  placeholder="例如：安徽信息工程学院 图书馆三楼"
                />

                <div className="row">
                  <button className="secondary" type="button" onClick={() => setPickerEnabled((value) => !value)}>
                    {pickerEnabled ? "关闭地图点选模式" : "开启地图点选模式"}
                  </button>
                  <button className="secondary" type="button" disabled={geocoding} onClick={onAutoFillCoordinates}>
                    {geocoding ? "解析中..." : "根据地址自动获取坐标"}
                  </button>
                </div>

                <label htmlFor="latitude">纬度</label>
                <input
                  id="latitude"
                  type="number"
                  step="0.000001"
                  value={newPlace.latitude}
                  onChange={(event) => setNewPlace((current) => ({ ...current, latitude: event.target.value }))}
                />

                <label htmlFor="longitude">经度</label>
                <input
                  id="longitude"
                  type="number"
                  step="0.000001"
                  value={newPlace.longitude}
                  onChange={(event) => setNewPlace((current) => ({ ...current, longitude: event.target.value }))}
                />
              </>
            ) : (
              <>
                <label htmlFor="canteenName">食堂名称</label>
                <input
                  id="canteenName"
                  value={newPlace.canteenName}
                  onChange={(event) => setNewPlace((current) => ({ ...current, canteenName: event.target.value }))}
                  placeholder="例如：一食堂"
                />

                <label htmlFor="canteenFloor">楼层</label>
                <input
                  id="canteenFloor"
                  value={newPlace.canteenFloor}
                  onChange={(event) => setNewPlace((current) => ({ ...current, canteenFloor: event.target.value }))}
                  placeholder="例如：二楼"
                />

                <label htmlFor="canteenWindow">窗口号</label>
                <input
                  id="canteenWindow"
                  value={newPlace.canteenWindow}
                  onChange={(event) => setNewPlace((current) => ({ ...current, canteenWindow: event.target.value }))}
                  placeholder="例如：8号窗口"
                />
              </>
            )}

            <div className="row">
              <button type="submit">添加地点</button>
            </div>
          </form>
        </article>

        <article className="card">
          <div className="section-head">
            <div>
              <h2>地点评价</h2>
              <p className="meta">选中地点后可查看历史评价，并新增或更新自己的评价记录。</p>
            </div>
            {selectedPlace && (
              <span className="viewer-role viewer-role-neutral">
                <Star size={14} strokeWidth={2.1} />
                {selectedPlace.reviewCount} 条评价
              </span>
            )}
          </div>

          {selectedPlace ? (
            <>
              <div className="map-selected-summary">
                <strong>{selectedPlace.title}</strong>
                <p>{selectedPlace.description ?? "暂无说明"}</p>
                <p className="meta">
                  {selectedPlace.category.name} | {formatPlaceLocation(selectedPlace)} | 评分：{formatRating(selectedPlace.avgRating)}
                </p>
              </div>

              <MapPlaceSummaryCard
                placeId={selectedPlace.id}
                placeTitle={selectedPlace.title}
                reviewCount={selectedPlace.reviewCount}
              />

              <form className="list" onSubmit={onSubmitReview}>
                <label htmlFor="reviewType">评价类型</label>
                <select
                  id="reviewType"
                  value={reviewForm.type}
                  onChange={(event) =>
                    setReviewForm((current) => ({
                      ...current,
                      type: event.target.value as "RECOMMEND" | "WARN",
                    }))
                  }
                >
                  <option value="RECOMMEND">推荐</option>
                  <option value="WARN">避雷</option>
                </select>

                <label htmlFor="rating">评分</label>
                <input
                  id="rating"
                  type="number"
                  min={1}
                  max={5}
                  value={reviewForm.rating}
                  onChange={(event) => setReviewForm((current) => ({ ...current, rating: Number(event.target.value) }))}
                />

                <label htmlFor="reviewContent">评价内容</label>
                <textarea
                  id="reviewContent"
                  value={reviewForm.content}
                  onChange={(event) => setReviewForm((current) => ({ ...current, content: event.target.value }))}
                  placeholder="说明推荐理由、避雷原因、排队情况或环境体验"
                />

                <div className="row">
                  <button type="submit">提交评价</button>
                </div>
              </form>

              <div className="list">
                {reviewsLoading ? (
                  <StatePanel
                    variant="loading"
                    title="正在加载评价"
                    description="正在读取该地点的历史评价，请稍候。"
                  />
                ) : reviews.length > 0 ? (
                  reviews.map((review) => (
                    <article key={review.id} className="card review-card">
                      <div className="section-head section-head-compact">
                        <span className={review.type === "RECOMMEND" ? "type-badge type-badge-map" : "type-badge type-badge-system"}>
                          {formatReviewType(review.type)}
                        </span>
                        <span className="meta">评分：{review.rating}</span>
                      </div>
                      <p>{review.content}</p>
                      <p className="meta">
                        {review.user.name ?? review.user.email ?? "匿名"} | {formatDate(review.createdAt)}
                      </p>
                    </article>
                  ))
                ) : (
                  <StatePanel
                    variant="empty"
                    title="当前地点暂无评价"
                    description="你可以提交第一条推荐或避雷评价，让地点信息更完整。"
                  />
                )}
              </div>
            </>
          ) : (
            <StatePanel
              variant="empty"
              title="请先选择一个地点"
              description="在左侧地点列表选择任意地点后，这里会展示评价详情与提交入口。"
            />
          )}
        </article>
      </section>
    </main>
  );
}
