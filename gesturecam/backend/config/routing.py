"""
WebSocket URL routing for GestureCAM.
"""
from django.urls import path
from apps.camera.consumers import FrameConsumer

websocket_urlpatterns = [
    path("ws/frame/", FrameConsumer.as_asgi()),
]
