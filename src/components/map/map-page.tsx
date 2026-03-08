"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { formatDate, requestApi } from "@/components/common/api";
import { MapCanvas } from "@/components/map/map-canvas";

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

export function MapMainPage() {
  const [categories, setCategories] = useState<MapCategory[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [places, setPlaces] = useState<MapPlace[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState("");
  const [reviews, setReviews] = useState<MapReview[]>([]);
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

  const mapPoints = useMemo(
    () =>
      places
        .filter((place) => place.latitude !== null && place.longitude !== null)
        .map((place) => ({
          id: place.id,
          title: place.title,
          categoryName: place.category.name,
          latitude: place.latitude as number,
          longitude: place.longitude as number,
        })),
    [places],
  );

  const textOnlyPlaces = useMemo(
    () => places.filter((place) => place.latitude === null || place.longitude === null),
    [places],
  );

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

  const loadPlaces = async (category: string) => {
    const query = new URLSearchParams({ page: "1", pageSize: "20" });
    if (category) {
      query.set("category", category);
    }

    setPlacesLoading(true);
    try {
      const result = await requestApi<MapPlaceListResponse>(`/api/map/places?${query.toString()}`);
      setPlaces(result.items);
    } finally {
      setPlacesLoading(false);
    }
  };

  const loadReviews = async (placeId: string) => {
    const result = await requestApi<MapReviewListResponse>(
      `/api/map/places/${placeId}/reviews?page=1&pageSize=30`,
    );
    setReviews(result.items);
  };

  useEffect(() => {
    requestApi<MapCategory[]>("/api/map/categories")
      .then((items) => {
        setCategories(items);
        if (items.length > 0) {
          setNewPlace((prev) =>
            prev.categoryCode ? prev : { ...prev, categoryCode: items[0].code },
          );
        }
      })
      .catch((err: Error) => {
        showError(err.message);
      });
  }, [showError]);

  useEffect(() => {
    loadPlaces(categoryFilter).catch((err: Error) => showError(err.message));
  }, [categoryFilter, showError]);

  useEffect(() => {
    if (selectedPlaceId) {
      loadReviews(selectedPlaceId).catch((err: Error) => showError(err.message));
    }
  }, [selectedPlaceId, showError]);

  // 统一触发地点刷新，避免多个入口重复拼接请求参数。
  const reloadPlaces = async (showRefreshNotice = false) => {
    try {
      clearFeedback();
      await loadPlaces(categoryFilter);
      if (showRefreshNotice) {
        showSuccess("地点列表已刷新");
      }
    } catch (err) {
      showError((err as Error).message);
    }
  };

  const onSubmitPlace = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    try {
      await requestApi("/api/map/places", {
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

      setNewPlace((prev) => ({
        ...prev,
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
    } catch (err) {
      showError((err as Error).message);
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
      const result = await requestApi<GeocodeResponse>(
        `/api/map/geocode?address=${encodeURIComponent(address)}`,
      );

      setNewPlace((prev) => ({
        ...prev,
        latitude: String(result.latitude),
        longitude: String(result.longitude),
      }));
      showInfo(`坐标来源：${result.provider}，解析结果：${result.displayName}`);
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setGeocoding(false);
    }
  };

  const onPickCoordinate = (coordinate: { latitude: number; longitude: number }) => {
    setNewPlace((prev) => ({
      ...prev,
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
    } catch (err) {
      showError((err as Error).message);
    }
  };

  const selectedPlace = useMemo(
    () => places.find((place) => place.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId],
  );

  const formatPlaceLocation = (place: MapPlace) => {
    if (place.locationType === "MAP_POINT") {
      return `地图坐标：${place.latitude ?? "-"}, ${place.longitude ?? "-"}`;
    }

    return `食堂定位：${place.locationLabel ?? "未填写"}`;
  };

  return (
    <main className="page-panel">
      <h1 className="page-title">校园地图</h1>
      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="list">
        <h2>筛选与总览</h2>
        <div className="row">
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
          <button
            className="secondary"
            type="button"
            onClick={() => reloadPlaces(true)}
            disabled={placesLoading}
          >
            {placesLoading ? "刷新中..." : "刷新地点"}
          </button>
        </div>
        <p className="meta">
          当前筛选共 {places.length} 个地点，其中 {mapPoints.length} 个可在地图显示，{textOnlyPlaces.length}
          个为文本定位（例如食堂窗口）。
        </p>
      </section>

      <section className="list">
        <h2>交互地图</h2>
        <MapCanvas
          points={mapPoints}
          pickerEnabled={newPlace.locationType === "MAP_POINT" && pickerEnabled}
          pickedCoordinate={pickedCoordinate}
          selectedPointId={selectedPlaceId}
          onSelectPoint={setSelectedPlaceId}
          onPickCoordinate={onPickCoordinate}
        />
        <p className="meta">
          默认以学校为中心。新增地图点位时，可开启“地图点选模式”后直接点击地图设置经纬度。
        </p>
        {mapPoints.length === 0 && (
          <p className="meta">
            当前筛选下暂无可显示坐标点。食堂窗口类地点仍会在下方“文本定位地点”中展示。
          </p>
        )}
      </section>

      <section className="list">
        <h2>地点列表</h2>
        {mapPoints.length > 0 && <h3>地图标记地点</h3>}
        {places
          .filter((place) => place.latitude !== null && place.longitude !== null)
          .map((place) => (
            <article key={place.id} className="card">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{place.title}</strong>
                <button className="secondary" onClick={() => setSelectedPlaceId(place.id)}>
                  定位并查看评价
                </button>
              </div>
              <p>{place.description ?? "无描述"}</p>
              <p className="meta">
                分类：{place.category.name} | 地址：{place.address ?? "未填写"} | {formatPlaceLocation(place)} |
                评分：{place.avgRating ?? "暂无"}（{place.reviewCount} 条）
              </p>
            </article>
          ))}

        {textOnlyPlaces.length > 0 && <h3>文本定位地点（食堂窗口等）</h3>}
        {textOnlyPlaces.map((place) => (
          <article key={place.id} className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{place.title}</strong>
              <button className="secondary" onClick={() => setSelectedPlaceId(place.id)}>
                查看评价
              </button>
            </div>
            <p>{place.description ?? "无描述"}</p>
            <p className="meta">
              分类：{place.category.name} | {formatPlaceLocation(place)} | 评分：{place.avgRating ?? "暂无"}（
              {place.reviewCount} 条）
            </p>
          </article>
        ))}
        {places.length === 0 && (
          <StatePanel
            variant="empty"
            title="当前筛选下暂无地点"
            description="可先在下方“添加地点”创建一条地图点位或食堂窗口定位。"
          />
        )}
      </section>

      <section className="list">
        <h2>添加地点</h2>
        <p className="meta">发布地点需要先完成 GitHub 登录。</p>
        <form className="list" onSubmit={onSubmitPlace}>
          <label htmlFor="categoryCode">分类</label>
          <select
            id="categoryCode"
            value={newPlace.categoryCode}
            onChange={(event) => setNewPlace((prev) => ({ ...prev, categoryCode: event.target.value }))}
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
              setNewPlace((prev) => ({ ...prev, locationType: nextType }));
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
            onChange={(event) => setNewPlace((prev) => ({ ...prev, title: event.target.value }))}
          />

          <label htmlFor="description">说明</label>
          <textarea
            id="description"
            value={newPlace.description}
            onChange={(event) => setNewPlace((prev) => ({ ...prev, description: event.target.value }))}
          />

          {newPlace.locationType === "MAP_POINT" ? (
            <>
              <label htmlFor="address">地址</label>
              <input
                id="address"
                value={newPlace.address}
                onChange={(event) => setNewPlace((prev) => ({ ...prev, address: event.target.value }))}
              />

              <div className="row">
                <button
                  className="secondary"
                  type="button"
                  onClick={() => setPickerEnabled((value) => !value)}
                >
                  {pickerEnabled ? "关闭地图点选模式" : "开启地图点选模式"}
                </button>
                <button
                  className="secondary"
                  type="button"
                  disabled={geocoding}
                  onClick={onAutoFillCoordinates}
                >
                  {geocoding ? "解析中..." : "根据地址自动获取坐标"}
                </button>
              </div>

              <label htmlFor="latitude">纬度</label>
              <input
                id="latitude"
                type="number"
                step="0.000001"
                value={newPlace.latitude}
                onChange={(event) => setNewPlace((prev) => ({ ...prev, latitude: event.target.value }))}
              />

              <label htmlFor="longitude">经度</label>
              <input
                id="longitude"
                type="number"
                step="0.000001"
                value={newPlace.longitude}
                onChange={(event) => setNewPlace((prev) => ({ ...prev, longitude: event.target.value }))}
              />
            </>
          ) : (
            <>
              <label htmlFor="canteenName">食堂名称</label>
              <input
                id="canteenName"
                value={newPlace.canteenName}
                onChange={(event) => setNewPlace((prev) => ({ ...prev, canteenName: event.target.value }))}
                placeholder="例如：一食堂"
              />

              <label htmlFor="canteenFloor">楼层</label>
              <input
                id="canteenFloor"
                value={newPlace.canteenFloor}
                onChange={(event) => setNewPlace((prev) => ({ ...prev, canteenFloor: event.target.value }))}
                placeholder="例如：二楼"
              />

              <label htmlFor="canteenWindow">窗口号</label>
              <input
                id="canteenWindow"
                value={newPlace.canteenWindow}
                onChange={(event) => setNewPlace((prev) => ({ ...prev, canteenWindow: event.target.value }))}
                placeholder="例如：8号窗口"
              />
            </>
          )}

          <div className="row">
            <button type="submit">添加地点</button>
          </div>
        </form>
      </section>

      <section className="list">
        <h2>地点评价</h2>
        {selectedPlaceId ? (
          <>
            {selectedPlace && (
              <p className="meta">
                当前地点：{selectedPlace.title}（{selectedPlace.category.name}，{formatPlaceLocation(selectedPlace)}）
              </p>
            )}
            <form className="list" onSubmit={onSubmitReview}>
              <label htmlFor="reviewType">评价类型</label>
              <select
                id="reviewType"
                value={reviewForm.type}
                onChange={(event) =>
                  setReviewForm((prev) => ({ ...prev, type: event.target.value as "RECOMMEND" | "WARN" }))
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
                onChange={(event) =>
                  setReviewForm((prev) => ({ ...prev, rating: Number(event.target.value) }))
                }
              />

              <label htmlFor="reviewContent">评价内容</label>
              <textarea
                id="reviewContent"
                value={reviewForm.content}
                onChange={(event) => setReviewForm((prev) => ({ ...prev, content: event.target.value }))}
              />

              <div className="row">
                <button type="submit">提交评价</button>
              </div>
            </form>
            <div className="list">
              {reviews.map((review) => (
                <article key={review.id} className="card">
                  <p>
                    {review.type} | 评分：{review.rating}
                  </p>
                  <p>{review.content}</p>
                  <p className="meta">
                    {review.user.name ?? review.user.email ?? "匿名"} | {formatDate(review.createdAt)}
                  </p>
                </article>
              ))}
              {reviews.length === 0 && <p>暂无评价。</p>}
            </div>
          </>
        ) : (
          <StatePanel
            variant="empty"
            title="请先选择一个地点"
            description="在上方地点列表点击“查看评价”后，即可查看历史评价并提交新评价。"
          />
        )}
      </section>
    </main>
  );
}
