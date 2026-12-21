from rest_framework.response import Response
from rest_framework.decorators import api_view, authentication_classes
from rest_framework import status
from django.contrib.auth.models import User
import requests as r
from .models import SavedRRequest
import os


# R backend endpoint; docker-compose sets R_BACKEND_URL=http://r-backend:3420
ip_address = os.environ.get("R_BACKEND_URL", "http://127.0.0.1:3420").removeprefix("http://")

# Views that only forward to the R backend are public (@authentication_classes([])) so a stale/unknown token cannot turn them into 401s.


@api_view(['POST'])
@authentication_classes([])
def boolean_columns(request):
    body = request.data
    base_url = "http://" + ip_address + "/boolean_columns"
    req = r.get(base_url, proxies = {'http': '','https': '',}, json=body)
    data = req.json()
    print(data)
    return Response(data)


@api_view(['POST'])
@authentication_classes([])
def numeric_columns(request):
    body = request.data
    base_url = "http://" + ip_address + "/numeric_columns"
    req = r.get(base_url, proxies = {'http': '','https': '',}, json=body)
    data = req.json()
    print(data)
    return Response(data)


@api_view(['POST'])
@authentication_classes([])
def summary(request):
    body = request.data
    groupindicator = request.query_params.get("groupindicator")
    controllvariables = request.query_params.get("controllvariables")
    mmethod = request.query_params.get("mmethod")
    mdistance = request.query_params.get("mdistance")
    mreplace = request.query_params.get("mreplace")
    mcaliper = request.query_params.get("mcaliper")
    mratio = request.query_params.get("mratio")
    mcalipervariables = request.query_params.get("mcalipervariables")
    balance_threshold = request.query_params.get("balance_threshold")
    params = {'groupindicator':groupindicator, 'controllvariables':controllvariables, 'mmethod':mmethod, 'mdistance':mdistance, 'mreplace':mreplace, 'mcaliper':mcaliper, 'mratio':mratio, 'mcalipervariables': mcalipervariables, 'balance_threshold': balance_threshold}
    base_url = "http://" + ip_address + "/summary"
    req = r.post(base_url, proxies = {'http': '','https': '',}, json=body, params=params)
    data = req.json()
    return Response(data)

@api_view(['POST'])
@authentication_classes([])
def result_data(request):
    body = request.data
    groupindicator = request.query_params.get("groupindicator")
    controllvariables = request.query_params.get("controllvariables")
    mmethod = request.query_params.get("mmethod")
    mdistance = request.query_params.get("mdistance")
    mreplace = request.query_params.get("mreplace")
    mcaliper = request.query_params.get("mcaliper")
    mratio = request.query_params.get("mratio")
    mcalipervariables = request.query_params.get("mcalipervariables")
    params = {'groupindicator':groupindicator, 'controllvariables':controllvariables, 'mmethod':mmethod, 'mdistance':mdistance, 'mreplace':mreplace, 'mcaliper':mcaliper, 'mratio':mratio, 'mcalipervariables': mcalipervariables}
    base_url = "http://" + ip_address + "/result_data"
    req = r.post(base_url, proxies = {'http': '','https': '',}, json=body, params=params)
    data = req.json()
    return Response(data)


@api_view(['POST'])
def save_request(request):
    try:
        data = request.data

        print(f"💾 DEBUG: Received data keys: {data.keys()}")
        print(f"💾 DEBUG: Data type: {type(data)}")

        user = None

        user_id = data.get('user_id')
        if user_id:
            try:
                user = User.objects.get(id=user_id)
                print(f"💾 DEBUG: Using user from data: {user.username}")
            except User.DoesNotExist:
                print(f"💾 DEBUG: User {user_id} not found, using anonymous")
                user = None
        
        if not user:
            if hasattr(request, 'user') and request.user.is_authenticated:
                user = request.user
                print(f"💾 DEBUG: Using authenticated user: {user.username}")
            else:
                user, created = User.objects.get_or_create(
                    username='anonymous',
                    defaults={'password': 'anonymous123'}
                )
                print(f"💾 DEBUG: Using anonymous user (created: {created})")

        saved_request = SavedRRequest.objects.create(
            user=user,
            groupindicator=data.get("groupindicator"),
            controllvariables=data.get("controllvariables"),
            mmethod=data.get("mmethod"),
            mdistance=data.get("mdistance"),
            mscoremethod=data.get("mscoremethod"),
            mreplace=data.get("mreplace", False),
            mratio=data.get("mratio"),
            mcaliper=data.get("mcaliper"),
            mcalipervariables=data.get("mcalipervariables"),
            dataset_json=data.get("dataset_json"),
        )
        
        print(f"💾 DEBUG: Successfully saved request ID: {saved_request.id}")
        return Response({"message": "Request saved.", "id": saved_request.id}, status=201)
        
    except Exception as e:
        print(f"❌ ERROR in save_request: {str(e)}")
        print(f"❌ ERROR type: {type(e)}")
        import traceback
        traceback.print_exc()
        return Response({"error": f"Fehler beim Speichern: {str(e)}"}, status=500)


@api_view(['GET'])
def list_requests(request):
    if hasattr(request, 'user') and request.user.is_authenticated:
        saved = SavedRRequest.objects.filter(user=request.user).order_by('-created_at')
    else:
        user_id = request.GET.get('user_id')
        if user_id:
            try:
                user = User.objects.get(id=user_id)
                saved = SavedRRequest.objects.filter(user=user).order_by('-created_at')
            except User.DoesNotExist:
                saved = SavedRRequest.objects.none()
        else:
            saved = SavedRRequest.objects.filter(user__username='anonymous').order_by('-created_at')
    
    result = [{
        "id": r.id,
        "created_at": r.created_at,
        "groupindicator": r.groupindicator,
        "controllvariables": r.controllvariables,
        "mmethod": r.mmethod,
        "mdistance": r.mdistance,
        "mscoremethod": r.mscoremethod,
        "mreplace": r.mreplace,
        "mratio": r.mratio,
        "mcaliper": r.mcaliper,
        "mcalipervariables": r.mcalipervariables,
    } for r in saved]
    return Response(result)


@api_view(['GET'])
def get_request(request, request_id):
    try:
        if hasattr(request, 'user') and request.user.is_authenticated:
            saved = SavedRRequest.objects.get(id=request_id, user=request.user)
        else:
            saved = SavedRRequest.objects.get(id=request_id)
    except SavedRRequest.DoesNotExist:
        return Response({"error": "Not found"}, status=404)

    return Response({
        "id": saved.id,
        "created_at": saved.created_at,
        "groupindicator": saved.groupindicator,
        "controllvariables": saved.controllvariables,
        "mmethod": saved.mmethod,
        "mdistance": saved.mdistance,
        "mscoremethod": saved.mscoremethod,
        "mreplace": saved.mreplace,
        "mratio": saved.mratio,
        "mcaliper": saved.mcaliper,
        "mcalipervariables": saved.mcalipervariables,
        "dataset_json": saved.dataset_json,
    })


@api_view(['DELETE'])
def delete_request(request, pk):
    try:
        if hasattr(request, 'user') and request.user.is_authenticated:
            r_request = SavedRRequest.objects.get(pk=pk, user=request.user)
        else:
            r_request = SavedRRequest.objects.get(pk=pk)
        
        r_request.delete()
        return Response({'message': 'Eintrag erfolgreich gelöscht.'}, status=status.HTTP_200_OK)
    except SavedRRequest.DoesNotExist:
        return Response({'error': 'Request not found'}, status=status.HTTP_404_NOT_FOUND)
